package com.example.demo.intent;

import java.util.Collection;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * 每个 AI 自己的意图清单。
 *
 * <p>这里是「多意图」的落点：三个域各有一套标签，互不共享。共用一套全局标签会出现
 * 「浇水」到底算养护还是天气、「上映」到底算番剧还是院线这类互相干扰，而域内分类只需要
 * 面对 4–9 个标签，精度远高于让一个模型一次分二十几类。
 *
 * <p>每个意图同时声明它需要的工具子集。识别结果不是给用户看的标签，而是直接拿来裁剪
 * {@code AssistantProfile.tools()} 的白名单——这才是识别层真正生效的地方。
 */
public final class IntentCatalog {

    public record IntentDef(String code, String label, String hint, Set<String> tools) {

        public IntentDef {
            tools = Set.copyOf(tools);
        }
    }

    private static final Map<IntentDomain, Map<String, IntentDef>> DEFS = new EnumMap<>(IntentDomain.class);

    static {
        Map<String, IntentDef> anime = new LinkedHashMap<>();
        anime.put("RECOGNIZE", new IntentDef("RECOGNIZE", "识图认番", "这是哪个番 / 这个角色是谁",
                Set.of("searchAnime", "searchAnimeCharacter", "webSearch", "searchLocalKnowledge")));
        anime.put("LOOKUP", new IntentDef("LOOKUP", "作品档案", "评分、制作方、集数、续作关系、在哪看",
                Set.of("searchAnime", "getAnimeDetail", "getAnimeRelations", "getAnimeWatchLinks", "searchAnimeCharacter")));
        anime.put("LIST", new IntentDef("LIST", "片单清单", "有哪些 / 某年片单 / 季番 / 排行榜",
                Set.of("listAnimeMoviesByYear", "getSeasonAnime", "getCurrentSeasonAnime", "getTopAnime",
                        "getUpcomingAnime", "getRecentAnimeMovies", "getUpcomingMovies", "searchAnimeMovie")));
        anime.put("RECOMMEND", new IntentDef("RECOMMEND", "推荐", "推荐几部 / 值得看 / 和某部类似的",
                Set.of("getAnimeRecommendations", "searchAnime", "getTopAnime")));
        anime.put("SCHEDULE", new IntentDef("SCHEDULE", "播出排期", "第几集、什么时候更新、今天播什么",
                Set.of("getAnimeAiringSchedule", "getCurrentSeasonAnime", "getAnimeNews")));
        anime.put("EVENT", new IntentDef("EVENT", "漫展活动", "漫展 / comicup / 动漫节 / 同人展 / 票务与场馆",
                Set.of("searchAnimeEventsChina", "webSearch")));
        anime.put("TICKET", new IntentDef("TICKET", "院线购票", "上映了吗 / 买票 / 排片",
                Set.of("getDomesticMovieTicketLinks", "getRecentAnimeMovies", "webSearch")));
        anime.put("THEATER", new IntentDef("THEATER", "影院与圣地", "附近影院 / 取景地 / 圣地巡礼 / 联动餐厅",
                Set.of("searchNearbyTheater", "getLocationInfo", "recommendAnimeRestaurants", "searchLocalKnowledge")));
        anime.put("REMIND", new IntentDef("REMIND", "追番提醒", "提醒我 / 到点通知我",
                Set.of("createAnimeReminder")));
        DEFS.put(IntentDomain.ANIME, anime);

        Map<String, IntentDef> plant = new LinkedHashMap<>();
        plant.put("CARE", new IntentDef("CARE", "日常养护", "浇水、光照、施肥、换盆、土壤",
                Set.of("searchLocalKnowledge", "webSearch")));
        plant.put("DIAGNOSE", new IntentDef("DIAGNOSE", "病虫害排查", "黄叶、蔫了、长虫、病斑、烂根",
                Set.of("analyzeFile", "webSearch", "searchLocalKnowledge")));
        plant.put("PET_SAFETY", new IntentDef("PET_SAFETY", "宠物安全", "猫狗能不能碰 / 有毒吗 / 误食怎么办",
                Set.of("webSearch", "searchLocalKnowledge")));
        plant.put("REMIND", new IntentDef("REMIND", "护理提醒", "提醒我浇水 / 到点提醒",
                Set.of("createCareReminder")));
        DEFS.put(IntentDomain.PLANT, plant);

        Map<String, IntentDef> travel = new LinkedHashMap<>();
        travel.put("PLAN", new IntentDef("PLAN", "行程规划", "几天怎么安排 / 路线怎么排",
                Set.of("searchLocalKnowledge", "webSearch", "getLocationInfo")));
        travel.put("POI", new IntentDef("POI", "景点住宿", "住哪个区 / 去哪玩 / 附近有什么",
                Set.of("getLocationInfo", "webSearch", "searchLocalKnowledge")));
        travel.put("FOOD", new IntentDef("FOOD", "美食", "吃什么 / 本地菜 / 餐厅",
                Set.of("webSearch", "searchLocalKnowledge")));
        travel.put("TRANSPORT", new IntentDef("TRANSPORT", "交通衔接", "怎么去 / 高铁 / 地铁 / 自驾 / 多久",
                Set.of("webSearch", "getLocationInfo")));
        travel.put("TRIP_WEATHER", new IntentDef("TRIP_WEATHER", "出行天气", "要不要带伞 / 那边冷不冷",
                Set.of("getWeather")));
        travel.put("GUIDE", new IntentDef("GUIDE", "语音导览", "读给我听 / 语音讲解 / 导览",
                Set.of("synthesizeSpeech", "searchLocalKnowledge")));
        DEFS.put(IntentDomain.TRAVEL, travel);

        Map<String, IntentDef> common = new LinkedHashMap<>();
        common.put("WEATHER", new IntentDef("WEATHER", "天气", "查天气 / 多少度",
                Set.of("getWeather")));
        common.put("TIME", new IntentDef("TIME", "时间", "几点 / 今天几号 / 星期几",
                Set.of("getCurrentTime")));
        common.put("IMAGE_GEN", new IntentDef("IMAGE_GEN", "生成图片", "画一张 / 生成图 / 换个风格重画",
                Set.of("generateImage")));
        common.put("TTS", new IntentDef("TTS", "语音合成", "读出来 / 语音播报",
                Set.of("synthesizeSpeech")));
        common.put("FILE_QA", new IntentDef("FILE_QA", "文档问答", "这个文件说了什么 / 帮我看这份材料",
                Set.of("analyzeFile")));
        common.put("CHITCHAT", new IntentDef("CHITCHAT", "闲聊", "打招呼、问你是谁、能力范围",
                Set.of("getCurrentTime")));
        common.put("OUT_OF_SCOPE", new IntentDef("OUT_OF_SCOPE", "超出范围", "与动漫、养护、旅行都无关的请求",
                Set.of()));
        DEFS.put(IntentDomain.COMMON, common);
    }

    private IntentCatalog() {
    }

    public static Map<String, IntentDef> of(IntentDomain domain) {
        return DEFS.getOrDefault(domain, Map.of());
    }

    public static Optional<IntentDef> find(IntentDomain domain, String code) {
        if (domain == null || code == null) return Optional.empty();
        return Optional.ofNullable(of(domain).get(code.trim().toUpperCase()));
    }

    /** 多标签 → 工具并集。返回空集合表示「不该靠工具回答」，调用方应退回域默认工具集。 */
    public static Set<String> toolsFor(IntentDomain domain, Collection<String> intents) {
        if (domain == null || intents == null || intents.isEmpty()) return Set.of();
        Set<String> tools = new LinkedHashSet<>();
        for (String intent : intents) {
            find(domain, intent).ifPresent(def -> tools.addAll(def.tools()));
        }
        return tools;
    }

    public static Set<String> codes(IntentDomain domain) {
        return of(domain).keySet();
    }

    /** 拼进判定提示词的标签表，改标签只需要改这里，提示词自动跟着变。 */
    public static String describeForPrompt() {
        StringBuilder sb = new StringBuilder();
        for (IntentDomain domain : List.of(IntentDomain.ANIME, IntentDomain.PLANT, IntentDomain.TRAVEL, IntentDomain.COMMON)) {
            sb.append('[').append(domain.id()).append(' ').append(domain.label()).append("]\n");
            for (IntentDef def : of(domain).values()) {
                sb.append("  ").append(def.code()).append(' ').append(def.label())
                        .append(" — ").append(def.hint()).append('\n');
            }
        }
        return sb.toString();
    }
}
