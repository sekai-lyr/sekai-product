package com.example.demo.diagnosis;

/**
 * 携带诊断快照的运行时异常。
 * 上层（Controller / 工具调用链）只要 catch 到这里，就能拿到结构化失败原因，
 * 不用再解析 "status: 429, body: {...}" 这种字符串。
 */
public class AiDiagnosisException extends RuntimeException {

    private final AiFailure failure;

    public AiDiagnosisException(AiFailure failure) {
        super(failure == null ? "AI 调用失败" : failure.getSummary());
        this.failure = failure;
    }

    public AiDiagnosisException(AiFailure failure, Throwable cause) {
        super(failure == null ? "AI 调用失败" : failure.getSummary(), cause);
        this.failure = failure;
    }

    public AiFailure getFailure() {
        return failure;
    }

    @Override
    public String getMessage() {
        AiFailure f = this.failure;
        if (f == null) return super.getMessage();
        return f.getSummary() + (f.getSuggestion() == null ? "" : " 建议：" + f.getSuggestion());
    }
}
