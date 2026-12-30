package com.example.demo.reverse;

import com.example.demo.ai.AssistantProfile;
import com.example.demo.vision.GeneralImageSearchService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/** 旅行反搜沿用专业图片搜索优先、通用图片反搜兜底、失败不阻断视觉核验的顺序。 */
@Slf4j
@Service
public class ReverseSearchRouter {
    private final TravelVisualSearchProvider travelProvider;
    private final GeneralImageSearchService generalFallback;
    public ReverseSearchRouter(TravelVisualSearchProvider travelProvider, GeneralImageSearchService generalFallback) {
        this.travelProvider = travelProvider;
        this.generalFallback = generalFallback;
    }
    public ReverseImageSearchProvider providerFor(AssistantProfile profile) {
        return profile == null ? null : travelProvider;
    }
    public String enrich(AssistantProfile profile, String imageUrl, String prompt) {
        if (travelProvider.enabled()) {
            String enriched = tryProvider(travelProvider, imageUrl, prompt);
            if (enriched != null) return enriched;
        }
        return tryGeneral(imageUrl, prompt, "核对风景、景点、地标、票据与行程；普通景观不能直接确定地点。");
    }
    public String enrichAuto(String imageUrl, String prompt) {
        return enrich(AssistantProfile.TRAVEL, imageUrl, prompt);
    }

    /** 域内 Provider 单次尝试；未命中或异常返回 null，交给调用方走兜底。 */
    private String tryProvider(ReverseImageSearchProvider provider, String imageUrl, String prompt) {
        try {
            ReverseSearchMatch match = provider.search(imageUrl);
            if (match == null) return null;
            return prompt + "\n\n" + provider.contextFor(match);
        } catch (Exception e) {
            log.warn("reverse search provider {} skipped: {}", provider.getClass().getSimpleName(), e.toString());
            return null;
        }
    }

    /** 通用识图兜底；domainHint 为领域核对指令（工具路径拿不到助手身份时为 null）。未命中或异常返回原 prompt。 */
    private String tryGeneral(String imageUrl, String prompt, String domainHint) {
        try {
            GeneralImageSearchService.GeneralMatch match = generalFallback.search(imageUrl);
            if (match == null) return prompt;
            return prompt + "\n\n" + generalFallback.contextFor(match, domainHint);
        } catch (Exception e) {
            log.warn("general reverse search skipped: {}", e.toString());
            return prompt;
        }
    }
}
