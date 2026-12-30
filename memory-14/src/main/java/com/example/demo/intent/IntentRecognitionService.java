package com.example.demo.intent;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorCompletionService;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

/**
 * 意图识别入口，默认走<strong>级联</strong>策略：
 * <ol>
 *   <li>判官 1 先答（通常就是一次 LLM 调用的成本）；</li>
 *   <li>它「理解」这句话（判定成功、域可投票、置信度过门槛、域与当前人格相符、无跨域标签）
 *       就直接采信，本轮只花 1 次调用的积分；</li>
 *   <li>任一信号不满足才并行拉起其余判官，走 {@link CrossValidationEngine} 交叉验证。</li>
 * </ol>
 *
 * <p>单票没有第二票兜底，所以级联的采信门槛（{@code intent.cascade-confidence}，默认 0.65）
 * 必须比三票模式的澄清阈值（{@code intent.min-confidence}，默认 0.55）更严。
 * {@code intent.cascade=false} 可退回旧的三模型并行模式。
 */
@Service
public class IntentRecognitionService {

    private static final Logger log = LoggerFactory.getLogger(IntentRecognitionService.class);

    private final IntentJudgeFactory judgeFactory;
    private final CrossValidationEngine engine;
    private final IntentProperties properties;
    private final IntentSessionStore sessionStore;
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();

    public IntentRecognitionService(IntentJudgeFactory judgeFactory,
                                    CrossValidationEngine engine,
                                    IntentProperties properties,
                                    IntentSessionStore sessionStore) {
        this.judgeFactory = judgeFactory;
        this.engine = engine;
        this.properties = properties;
        this.sessionStore = sessionStore;
    }

    public IntentJudgement recognize(String message) {
        return recognize(message, null, null);
    }

    public IntentJudgement recognize(String message, String priorHint) {
        return recognize(message, priorHint, null);
    }

    /** 带会话上下文的判定：自动带上一轮摘要，并把本轮结果记下来供下一轮追问用。 */
    public IntentJudgement recognizeForConversation(String message, String conversationId) {
        return recognizeForConversation(message, conversationId, null);
    }

    /**
     * @param priorHint 上一轮的判定摘要，用于「那这部呢」这类追问；不参与投票，只给模型当上下文
     * @param persona   当前对话的人格域（anime/plant/travel）。判官 1 判到别的域时视为「不理解」，
     *                  升级交叉验证去确认是判错了还是用户真的在跨域提问
     */
    public IntentJudgement recognizeForConversation(String message, String conversationId, IntentDomain persona) {
        IntentJudgement judgement = recognize(message, sessionStore.hint(conversationId), persona);
        sessionStore.remember(conversationId, judgement);
        return judgement;
    }

    /**
     * @param priorHint 上一轮的判定摘要
     * @param persona   当前人格域，可为 null（不知道人格时不做这条校验）
     */
    public IntentJudgement recognize(String message, String priorHint, IntentDomain persona) {
        long start = System.currentTimeMillis();
        if (!properties.isEnabled()) {
            return IntentJudgement.disabled(0);
        }
        if (message == null || message.isBlank()) {
            return IntentJudgement.unknown("空消息", List.of(), 0);
        }

        List<IntentJudge> judges = judgeFactory.judges();
        if (judges.isEmpty()) {
            return IntentJudgement.unknown("没有可用的判定模型，检查 intent.judges[*].api-key",
                    List.of(), System.currentTimeMillis() - start);
        }

        if (!properties.isCascade() || judges.size() == 1) {
            return validateParallel(judges, message, priorHint, start);
        }
        return validateCascaded(judges, message, priorHint, persona, start);
    }

    /** 旧路径：全员并行投票 + 凑够两票同域提前返回。 */
    private IntentJudgement validateParallel(List<IntentJudge> judges, String message, String priorHint, long start) {
        List<IntentVerdict> verdicts =
                collectVerdicts(judges, message, priorHint, start + properties.getJudgeTimeoutMs());
        long cost = System.currentTimeMillis() - start;
        IntentJudgement judgement = engine.validate(verdicts, cost);

        log.info("[intent] '{}' -> {}/{} conf={} agreement={} validation={} {}ms", abbreviate(message),
                judgement.domain().id(), judgement.primaryIntent(), round(judgement.confidence()),
                round(judgement.agreement()), judgement.validation(), cost);
        return judgement;
    }

    /** 级联路径：判官 1 先答，不理解才升级。 */
    private IntentJudgement validateCascaded(List<IntentJudge> judges, String message, String priorHint,
                                             IntentDomain persona, long start) {
        IntentJudge first = judges.get(0);
        IntentVerdict firstVerdict = first.judge(message, priorHint);

        String escalateReason = escalationReason(firstVerdict, persona);
        if (escalateReason == null) {
            long cost = System.currentTimeMillis() - start;
            log.info("[intent] 级联命中 '{}' -> {}/{} conf={} {}ms", abbreviate(message),
                    firstVerdict.domain().id(), firstVerdict.primaryIntent(),
                    round(firstVerdict.confidence()), cost);
            return engine.validate(List.of(firstVerdict), cost);
        }

        log.info("[intent] 判官1({})未采信 '{}'：{}，升级交叉验证", first.name(), abbreviate(message), escalateReason);
        List<IntentVerdict> verdicts = new ArrayList<>();
        verdicts.add(firstVerdict);
        // 判官 1 已消耗的预算从总预算里扣，剩下的给升级票
        verdicts.addAll(collectVerdicts(judges.subList(1, judges.size()), message, priorHint,
                start + properties.getJudgeTimeoutMs()));

        long cost = System.currentTimeMillis() - start;
        IntentJudgement judgement = engine.validate(verdicts, cost);
        log.info("[intent] 级联升级 '{}' -> {}/{} conf={} agreement={} {}ms", abbreviate(message),
                judgement.domain().id(), judgement.primaryIntent(), round(judgement.confidence()),
                round(judgement.agreement()), cost);
        return judgement.withNote("级联升级：" + escalateReason);
    }

    /**
     * 判官 1 的结果是否可以直接采信。返回 null 表示可以；
     * 返回文字即升级原因（同时写进结论 note，方便统计升级率）。
     */
    private String escalationReason(IntentVerdict verdict, IntentDomain persona) {
        if (!verdict.ok()) {
            return "判定失败：" + verdict.error();
        }
        if (!verdict.domain().isVotable()) {
            return "判为未知域";
        }
        if (verdict.confidence() < properties.getCascadeConfidence()) {
            return "置信度 " + round(verdict.confidence()) + " 低于门槛 " + properties.getCascadeConfidence();
        }
        if (persona != null && verdict.domain() != persona && verdict.domain() != IntentDomain.COMMON) {
            return "判定域 " + verdict.domain().id() + " 与当前人格 " + persona.id() + " 不符";
        }
        if (!verdict.secondaryDomains().isEmpty()) {
            return "出现跨域标签 " + verdict.secondaryDomains().stream()
                    .map(IntentDomain::id).reduce((a, b) -> a + "/" + b).orElse("");
        }
        return null;
    }

    /**
     * 并行收集给定的判官票。
     *
     * <p>等待策略——<strong>凑够两票且同域就提前返回</strong>，不陪最慢的模型一起等。
     * 两个模型给出一致结论说明这件事没有歧义，第三票改变不了结果（2:1 仍是多数）；
     * 只有前两票分歧时才继续等第三票当仲裁，等不到就按分歧处理（要求澄清）。
     * 没回来的模型补一条失败记录，方便在页面上看出「这次只用了两票」。
     */
    private List<IntentVerdict> collectVerdicts(List<IntentJudge> judges, String message,
                                                String priorHint, long deadline) {
        Map<String, Double> weights = new LinkedHashMap<>();
        ExecutorCompletionService<IntentVerdict> completion = new ExecutorCompletionService<>(executor);
        for (IntentJudge judge : judges) {
            weights.put(judge.name(), judge.weight());
            completion.submit(() -> judge.judge(message, priorHint));
        }

        List<IntentVerdict> verdicts = new ArrayList<>();
        while (verdicts.size() < judges.size()) {
            long remaining = deadline - System.currentTimeMillis();
            if (remaining <= 0) break;
            Future<IntentVerdict> future;
            try {
                future = completion.poll(remaining, TimeUnit.MILLISECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                break;
            }
            if (future == null) break;
            verdicts.add(read(future));

            if (verdicts.size() >= 2 && agreedOnDomain(verdicts)) {
                // 已经形成多数，第三票改变不了结论。顺手把已经跑完的那票捞进来，不额外等。
                Future<IntentVerdict> ready = completion.poll();
                if (ready != null) verdicts.add(read(ready));
                break;
            }
        }

        for (Map.Entry<String, Double> entry : weights.entrySet()) {
            boolean arrived = verdicts.stream().anyMatch(v -> entry.getKey().equals(v.judge()));
            if (!arrived) {
                verdicts.add(IntentVerdict.failure(entry.getKey(), entry.getValue(), 0, "超出判定预算，已跳过"));
            }
        }
        return verdicts;
    }

    private IntentVerdict read(Future<IntentVerdict> future) {
        try {
            return future.get();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return IntentVerdict.failure("unknown", 1.0, 0, "判定线程被中断");
        } catch (Exception e) {
            return IntentVerdict.failure("unknown", 1.0, 0, rootMessage(e));
        }
    }

    /** 已有两票成功且域一致，才算形成多数；失败的票不参与判断。 */
    private boolean agreedOnDomain(List<IntentVerdict> verdicts) {
        List<IntentVerdict> ok = verdicts.stream().filter(IntentVerdict::ok).toList();
        if (ok.size() < 2) return false;
        IntentVerdict first = ok.get(0);
        IntentVerdict second = ok.get(1);
        return first.domain().isVotable() && first.domain() == second.domain();
    }

    private static String rootMessage(Throwable error) {
        Throwable cursor = error;
        while (cursor.getCause() != null && cursor.getCause() != cursor) cursor = cursor.getCause();
        String message = cursor.getMessage();
        return message == null || message.isBlank() ? cursor.getClass().getSimpleName() : message;
    }

    private static double round(double value) {
        return Math.round(value * 100) / 100.0;
    }

    private static String abbreviate(String text) {
        if (text == null) return "";
        return text.length() <= 40 ? text : text.substring(0, 40) + "...";
    }
}
