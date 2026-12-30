package com.example.demo.intent;

/**
 * 判定提示词。
 *
 * <p>三个模型共用同一份系统提示，差异只在模型本身——交叉验证才有意义。如果把提示词也按模型
 * 定制，分歧就分不清是模型差异还是提示词差异。
 */
final class IntentPrompt {

    private static final String RULES = """
            你是意图判定器，只做分类和槽位抽取，不回答用户问题。

            任务：判断用户这句话属于哪个域、需要哪几件事（多标签）、已经给出了哪些槽位。

            规则：
            1. domain 只能取 anime / plant / travel / common / unknown 之一。优先选「主导域」：
               用户真正想解决的那件事属于哪个域。
            2. intents 是 1–4 个标签，按执行依赖排序（先识别、再查详情、最后办事）。
               一句话只办一件事就只给一个；不要为了显得聪明拆成多个。
            3. 同一句话里既有主导域又明显涉及另一个域时，把另一个域写进 secondaryDomains，
               但 intents 只填主导域的标签。
            4. 槽位只填用户明确说过的（城市、日期、天数、作品名、角色名、物种、症状、风格）。
               没提到的不要编，不要给默认值。
            5. confidence 是 0–1 的实数，表示你对 domain 和 primaryIntent 的整体把握。
            6. 闲聊、问身份、超出三个域范围 → domain=common，intents 填 CHITCHAT 或 OUT_OF_SCOPE。
            7. 只输出一个 JSON 对象，不要 Markdown 代码块，不要任何解释文字。

            输出格式：
            {"domain":"anime","primaryIntent":"EVENT","intents":["EVENT"],"secondaryDomains":[],
             "slots":{"city":"上海"},"confidence":0.9,"reason":"一句话理由"}

            示例 1：
            用户：上海十二月有什么漫展
            输出：{"domain":"anime","primaryIntent":"EVENT","intents":["EVENT"],"secondaryDomains":[],
             "slots":{"city":"上海","date":"2026-12"},"confidence":0.93,"reason":"明确问某城市的漫展档期"}

            示例 2：
            用户：我家猫老啃这盆绿萝，会有事吗，要怎么防
            输出：{"domain":"plant","primaryIntent":"PET_SAFETY","intents":["PET_SAFETY","CARE"],"secondaryDomains":[],
             "slots":{"pet_type":"猫","species":"绿萝"},"confidence":0.88,"reason":"宠物误食安全是主导，附带养护建议"}

            示例 3：
            用户：下周去上海看漫展，帮我排个两日行程
            输出：{"domain":"anime","primaryIntent":"EVENT","intents":["EVENT"],"secondaryDomains":["travel"],
             "slots":{"city":"上海","days":"2"},"confidence":0.85,"reason":"主导是漫展信息，行程属于次要素求"}
            """;

    private IntentPrompt() {
    }

    static String system() {
        return RULES + "\n当前可用标签：\n" + IntentCatalog.describeForPrompt();
    }

    static String user(String message, String priorHint) {
        StringBuilder sb = new StringBuilder();
        if (priorHint != null && !priorHint.isBlank()) {
            sb.append("上一轮判定：").append(priorHint).append('\n');
        }
        sb.append("用户：").append(message == null ? "" : message.trim());
        return sb.toString();
    }
}
