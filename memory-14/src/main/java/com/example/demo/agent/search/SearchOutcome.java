package com.example.demo.agent.search;

import java.util.List;
import java.util.Map;

/**
 * 检索结果三态。
 *
 * OK            ：拿到与提问相关的结果
 * NO_RELEVANT   ：通道正常，但原始结果均与提问无关（不等于「不存在」，只是这次没搜到）
 * PROVIDER_ERROR：所有通道都失败（更不等于「不存在」，必须如实告知用户是服务问题）
 */
public record SearchOutcome(Status status,
                            List<SearchItem> items,
                            List<String> queries,
                            Map<String, String> providerErrors,
                            int rawCount,
                            long elapsedMs) {

    public enum Status { OK, NO_RELEVANT, PROVIDER_ERROR }

    public static SearchOutcome of(Status status, List<SearchItem> items, List<String> queries,
                                   Map<String, String> errors, int rawCount, long elapsedMs) {
        return new SearchOutcome(status, items, queries, errors, rawCount, elapsedMs);
    }

    public boolean isOk() {
        return status == Status.OK;
    }
}
