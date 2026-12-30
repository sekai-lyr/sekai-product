package com.example.demo.agent.search;

import java.util.List;

/**
 * 搜索通道抽象。一个通道只负责「按给定关键词把结果取回来」，不做相关性判断。
 *
 * 契约（很重要，直接决定上层能不能正确归因）：
 *  - 抛异常 = 通道故障（网络、反爬、鉴权失败）
 *  - 返回空列表 = 通道正常，但确实没有结果
 * 两者绝不可混用，否则上层会把「服务挂了」说成「没有这个信息」。
 *
 * 注意：这里刻意不提供「该通道是否适合这个查询」之类的判断方法。
 * 用哪个通道查什么，是模型通过选择工具和参数来决定的（意图层），
 * 不是靠 Java 里的关键词规则猜出来的。规则化判断只会变成调不完的 if-else 和必然的误判。
 */
public interface SearchProvider {

    String name();

    List<SearchItem> search(String query, SearchOptions options) throws Exception;

    /**
     * 是否支持站点限定（include / exclude）。
     *
     * 这是**能力声明**，不是「该通道适合这个查询」的判断——后者仍然是模型的活。
     * 上层只在 options 要求站点过滤时用它筛掉不具备该能力的通道，
     * 避免拿全网结果冒充「限于官方站点」的结果。
     */
    default boolean supportsSiteFilter() {
        return false;
    }
}
