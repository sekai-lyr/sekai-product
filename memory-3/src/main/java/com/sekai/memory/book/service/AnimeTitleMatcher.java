package com.sekai.memory.book.service;

import tools.jackson.databind.JsonNode;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * 番剧标题匹配。
 *
 * <p>设计目标是“名字正确就能一次命中”：真实归档里大部分失败并不是搜索源找不到作品，
 * 而是评分规则过多、互相扣分，把本来正确的正片压到置信门槛之下。这里的评分只保留
 * 少量稳定层次：
 *
 * <ol>
 *   <li>归一化两侧（全半角、标点、简繁差异、季数写法）后再比较；</li>
 *   <li>精确命中 &gt; 前缀命中 &gt; 包含命中；别名与中文名同权；</li>
 *   <li>平台加权：TV / WEB 正片优先，OVA、剧场版、其他（同人、短片）降权；</li>
 *   <li>用户明确写了剧场版时反过来给剧场版加权；</li>
 * </ol>
 */
final class AnimeTitleMatcher {

    /** 季数 / 期数，兼容「第二季」「Season 2」「S2」「2nd Season」「第2クール」。 */
    private static final Pattern SEASON = Pattern.compile(
            "第\\s*([0-9一二三四五六七八九十两]+)\\s*[季期部]|"
                    + "(?:season\\s*|\\bs)([0-9]+)\\b|"
                    + "\\b([0-9]+)(?:st|nd|rd|th)\\s*season\\b|"
                    + "\\b(first|second|third|fourth|fifth)\\s*season\\b|"
                    + "第\\s*([0-9一二三四五六七八九十两]+)\\s*クール",
            Pattern.CASE_INSENSITIVE);

    /** 剧场版、电影标记。 */
    private static final Pattern MOVIE = Pattern.compile(
            "剧场版|劇場版|电影|映画|the\\s*movie|movie", Pattern.CASE_INSENSITIVE);

    /** 明显不是正片的修饰语：同人、短片、总集篇、回顾、PV、CM 等。 */
    private static final Pattern SIDE_PIECE = Pattern.compile(
            "同人|粉丝制作|短片|总集篇|総集編|回忆篇|回顾|特别PV|特别映像|"
                    + "\\bPV\\b|\\bCM\\b|预告|花絮|制作特辑|访谈|opening|ending|"
                    + "\\bOAD\\b|\\bOVA\\b|\\bONA\\b|\\bSP\\b|特别篇|特別篇|番外篇|"
                    + "迷你动画|短篇动画|声优|广播剧|原声|音乐集",
            Pattern.CASE_INSENSITIVE);

    /**
     * 常见译名 / 副标题译法差异，统一成上游的写法后再比较。
     *
     * <p>这些是「名字其实是对的，但中日英三种写法对不上」的高频情形。
     * 只做等义替换，不做模糊猜测，避免把不同作品混成一部。
     */
    private static final Map<String, String> SEARCH_ALIASES = Map.ofEntries(
            Map.entry("亚托莉", "ATRI"),
            Map.entry("选择项目", "SELECTION PROJECT"),
            Map.entry("亲爱的弗兰克斯", "DARLING in the FRANXX"),
            Map.entry("新 狼与香辛料", "狼与香辛料 行商邂逅贤狼"),
            Map.entry("我想要吃掉你的胰脏", "我想吃掉你的胰脏"),
            Map.entry("瑠璃", "琉璃"),
            Map.entry("特別编集版", "特别编辑版"),
            Map.entry("特别编集版", "特别编辑版"),
            Map.entry("超かぐや姫", "超辉夜姬"),
            // 副标题的中英日不同写法
            Map.entry("ultra romantic", "超级浪漫"),
            Map.entry("ウルトラロマンティック", "超级浪漫"),
            Map.entry("last game", "last game"),
            Map.entry("the movie", "剧场版"),
            Map.entry("first kiss", "初吻"),
            Map.entry("ファーストキッス", "初吻"));

    /** 在归一化前把常见副标题写法统一掉，避免「-Ultra Romantic-」和「-超级浪漫-」被当成两部。 */
    private static String unifySubtitles(String value) {
        String lower = value.toLowerCase(Locale.ROOT);
        for (var entry : SEARCH_ALIASES.entrySet()) {
            lower = lower.replace(entry.getKey().toLowerCase(Locale.ROOT), entry.getValue().toLowerCase(Locale.ROOT));
        }
        return lower;
    }

    /** 简繁与异体字收敛，避免「從零」和「从零」被当成两个作品。 */
    private static final Map<Character, Character> SIMPLIFIED = buildSimplifiedMap();

    private static Map<Character, Character> buildSimplifiedMap() {
        String[][] pairs = {
                {"從", "从"}, {"零", "零"}, {"異", "异"}, {"世", "世"}, {"界", "界"},
                {"龍", "龙"}, {"與", "与"}, {"為", "为"}, {"這", "这"}, {"個", "个"},
                {"們", "们"}, {"時", "时"}, {"間", "间"}, {"會", "会"}, {"長", "长"},
                {"劍", "剑"}, {"學", "学"}, {"園", "园"}, {"實", "实"}, {"驗", "验"},
                {"橋", "桥"}, {"門", "门"}, {"黨", "党"}, {"爭", "争"}, {"幹", "干"},
                {"線", "线"}, {"條", "条"}, {"樂", "乐"}, {"隊", "队"}, {"戰", "战"},
                {"記", "记"}, {"憶", "忆"}, {"錄", "录"}, {"靈", "灵"}, {"魂", "魂"},
                {"愛", "爱"}, {"戀", "恋"}, {"願", "愿"}, {"夢", "梦"}, {"現", "现"},
                {"終", "终"}, {"點", "点"}, {"擊", "击"}, {"殺", "杀"}, {"機", "机"},
                {"鋼", "钢"}, {"鐵", "铁"}, {"響", "响"}, {"風", "风"}, {"雨", "雨"},
                {"電", "电"}, {"光", "光"}, {"影", "影"}, {"術", "术"}, {"師", "师"},
                {"館", "馆"}, {"樓", "楼"}, {"鳥", "鸟"}, {"魚", "鱼"}, {"貓", "猫"},
                {"魔", "魔"}, {"術", "术"}, {"師", "师"}, {"聖", "圣"}, {"誕", "诞"},
                {"戰", "战"}, {"記", "记"}, {"創", "创"}, {"業", "业"}, {"華", "华"},
                {"嬢", "娘"}, {"樣", "样"}, {"少爺", "少爷"}, {"戲", "戏"}, {"團", "团"},
                {"歡", "欢"}, {"樂", "乐"}, {"園", "园"}, {"隱", "隐"}, {"藏", "藏"},
                {"葉", "叶"}, {"実", "实"}, {"驗", "验"}, {"觀", "观"}, {"測", "测"},
                {"腦", "脑"}, {"筋", "筋"}, {"殘", "残"}, {"酷", "酷"}, {"児", "儿"},
                {"童", "童"}, {"話", "话"}, {"語", "语"}, {"讀", "读"}, {"寫", "写"},
                {"書", "书"}, {"畫", "画"}, {"聲", "声"}, {"優", "优"}, {"劣", "劣"},
        };
        Map<Character, Character> map = new java.util.HashMap<>();
        for (String[] pair : pairs) {
            map.put(pair[0].charAt(0), pair[1].charAt(0));
        }
        return Map.copyOf(map);
    }

    static String searchTerm(String title) {
        String value = normalizeWidth(title);
        value = SEASON.matcher(value).replaceAll(" ");
        // 把已知副标题译法统一掉，避免英文副标题稀释搜索相关性
        // （例如「辉夜大小姐想让我告白 -Ultra Romantic-」→「…超级浪漫」）
        value = unifySubtitlesPreserveWidth(value);
        return value.replaceAll("\\s+", " ").trim();
    }

    /**
     * 副标题型别名：只在「用户写法是外文、上游收录的是中文」时才替换，
     * 且仅用于搜索词构造，不影响首次搜索的中文原名。
     */
    private static final Map<String, String> SUBTITLE_ALIASES = Map.ofEntries(
            Map.entry("ultra romantic", "超级浪漫"),
            Map.entry("ウルトラロマンティック", "超级浪漫"),
            Map.entry("the movie", "剧场版"),
            Map.entry("first kiss", "初吻"),
            Map.entry("ファーストキッス", "初吻"));

    /** 与 {@link #unifySubtitles} 同义，但保留原始大小写与空格，用于构造搜索词。 */
    private static String unifySubtitlesPreserveWidth(String value) {
        String result = value;
        for (var entry : SUBTITLE_ALIASES.entrySet()) {
            result = result.replaceAll("(?i)" + Pattern.quote(entry.getKey()),
                    java.util.regex.Matcher.quoteReplacement(entry.getValue()));
        }
        return result;
    }

    /** 主标题：剥掉副标题（连字符、波浪线包裹的部分），用于失败后二次搜索。 */
    static String mainTitle(String title) {
        String value = normalizeWidth(title);
        value = value.replaceAll("[\\-–—~～]{1}[^\\-–—~～]{2,40}[\\-–—~～]{1}", " ");
        value = value.replaceAll("[：:].*$", " ");
        value = MOVIE.matcher(value).replaceAll(" ");
        value = SEASON.matcher(value).replaceAll(" ");
        return value.replaceAll("\\s+", " ").trim();
    }

    static List<String> fallbackTerms(String title) {
        var terms = new LinkedHashSet<String>();
        SEARCH_ALIASES.forEach((alias, canonical) -> {
            if (title.contains(alias)) terms.add(canonical);
        });
        String clean = stripDecorations(title);
        if (!searchTerm(title).equals(title.trim())) terms.add(title.trim());
        if (!clean.equals(title)) terms.add(clean);
        // 主标题（剥离副标题）优先：英文副标题会稀释搜索相关性
        String main = mainTitle(title);
        if (!main.isBlank() && !main.equals(searchTerm(title))) terms.add(main);
        // 中文主标题（≥3 字）单独再查一次，避免副标题干扰搜索源。
        var chunks = Pattern.compile("[\\p{IsHan}]{3,}").matcher(searchTerm(title));
        while (chunks.find()) terms.add(chunks.group());
        for (String part : clean.split("[：:！!？?～~·・—–]|\\s+-\\s*")) {
            if (part.trim().length() >= 3) terms.add(part.trim());
        }
        terms.remove(searchTerm(title));
        return terms.stream().limit(5).toList();
    }

    record Match(JsonNode subject, int score, String reason) {}

    /** 去掉剧场版/合集等修饰，留下主标题用于二次搜索。 */
    private static String stripDecorations(String title) {
        return MOVIE.matcher(title).replaceAll(" ")
                .replaceAll("合集|总集篇|総集編|合集篇", " ")
                .replaceAll("\\s+", " ").trim();
    }

    static String normalize(String title) {
        if (title == null) return "";
        String value = unifySubtitles(normalizeWidth(title));
        // 季数统一成 seasonN，避免「第二季」「Season 2」「S2」被当成不同作品。
        var matcher = SEASON.matcher(value);
        StringBuilder canonical = new StringBuilder();
        while (matcher.find()) {
            String number = matcher.group(1) != null ? matcher.group(1)
                    : matcher.group(2) != null ? matcher.group(2)
                    : matcher.group(3) != null ? matcher.group(3)
                    : matcher.group(4) != null ? matcher.group(4) : matcher.group(5);
            matcher.appendReplacement(canonical, "season" + seasonNumber(number));
        }
        matcher.appendTail(canonical);
        String result = canonical.toString();
        // 简繁 + 假名宽窄 + 去掉全部标点与空白
        StringBuilder sb = new StringBuilder(result.length());
        for (int i = 0; i < result.length(); i++) {
            char ch = result.charAt(i);
            Character simplified = SIMPLIFIED.get(ch);
            sb.append(simplified == null ? ch : simplified);
        }
        return sb.toString().replaceAll("[\\p{P}\\p{Z}\\s]", "");
    }

    /** 全角转半角、统一各类冒号与连接符。 */
    private static String normalizeWidth(String value) {
        String nfkc = Normalizer.normalize(value == null ? "" : value, Normalizer.Form.NFKC);
        return nfkc
                .replace('：', ':')
                .replace('！', '!')
                .replace('？', '?')
                .replace('　', ' ')
                .replaceAll("[～~〜]", "~");
    }

    private static int seasonNumber(String value) {
        return switch (value.toLowerCase(Locale.ROOT)) {
            case "first", "一" -> 1;
            case "second", "二", "两" -> 2;
            case "third", "三" -> 3;
            case "fourth", "四" -> 4;
            case "fifth", "五" -> 5;
            default -> {
                if (value.matches("[0-9]+")) yield value.length() < 4 ? Integer.parseInt(value) : 999;
                int tens = value.indexOf('十');
                if (tens >= 0) {
                    int head = tens == 0 ? 1 : "一二三四五六七八九".indexOf(value.charAt(0)) + 1;
                    int tail = tens == value.length() - 1 ? 0 : "一二三四五六七八九".indexOf(value.charAt(tens + 1)) + 1;
                    yield head * 10 + tail;
                }
                yield "一二三四五六七八九".indexOf(value.charAt(0)) + 1;
            }
        };
    }

    /**
     * 对搜索结果打分排序。
     *
     * <p>分数分层（不再互相扣分）：
     * <pre>
     * 100 名称/别名归一化后精确相等（正片平台）
     *  96 精确相等但平台偏低（OVA/剧场版/其他）
     *  88 候选名称以查询开头
     *  80 查询包含在候选名称里
     *  70 相似度 &gt;= 0.72 的近似拼写
     * </pre>
     */
    static List<Match> rank(JsonNode result, String title) {
        String query = normalize(title);
        String base = normalize(searchTerm(title));
        String querySeason = seasonToken(query);
        boolean wantsMovie = MOVIE.matcher(title).find();
        boolean queryIsLongEnough = query.length() >= 3;

        List<Match> matches = new ArrayList<>();
        boolean collectionQuery = title.contains("合集") || title.contains("总集篇") || title.contains("総集編");
        // 合集场景的系列名：去掉「剧场版/合集」后的词干，用于放行同系列剧场版
        String collectionSeries = collectionQuery ? normalize(stripDecorations(searchTerm(title))) : "";
        int index = 0;
        for (JsonNode subject : result.path("data")) {
            index++;
            if (subject.path("type").asInt(2) != 2) continue;

            List<String> names = collectNames(subject);
            String platform = subject.path("platform").asText("");
            String primary = normalize(names.isEmpty() ? "" : names.getFirst());
            if (primary.isBlank()) continue;

            int best = 0;
            String reason = "相关作品，请确认季数和版本";

            for (String name : names) {
                String candidate = normalize(name);
                String candidateBase = normalize(searchTerm(name));
                if (candidate.isBlank()) continue;

                // 1. 完整名称精确相等（含季数），这是最强信号
                if (query.equals(candidate)) {
                    int score = isSerialPlatform(platform) ? 100 : 96;
                    if (best < score) {
                        best = score;
                        reason = "名称或别名完全匹配";
                    }
                    continue;
                }

                // 2. 用户没写季数，候选也没季数 → 基础名精确相等
                if (querySeason.isEmpty() && seasonToken(candidate).isEmpty()
                        && !query.isBlank() && query.equals(candidateBase)) {
                    int score = isSerialPlatform(platform) ? 100 : 96;
                    if (best < score) {
                        best = score;
                        reason = "名称或别名完全匹配";
                    }
                    continue;
                }

                // 2b. 用户写了第一季，候选无季数 → 视作同一部（正片才有资格）
                if ("season1".equals(querySeason) && seasonToken(candidate).isEmpty()
                        && isSerialPlatform(platform) && query.replace("season1", "").equals(candidateBase)
                        && !candidateBase.isBlank()) {
                    if (best < 96) {
                        best = 96;
                        reason = "第一季名称匹配";
                    }
                    continue;
                }

                // 3b. 剧场版：去掉「剧场版」标记后再比较基础名
                if (wantsMovie) {
                    String queryNoMovie = query.replace("剧场版", "");
                    String candidateNoMovie = candidate.replace("剧场版", "");
                    if (!queryNoMovie.isBlank() && !candidateNoMovie.isBlank()
                            && (queryNoMovie.equals(candidateNoMovie)
                                || (!base.isBlank() && queryNoMovie.equals(candidateBase.replace("剧场版", ""))))) {
                        int score = "剧场版".equals(platform) ? 100 : 96;
                        if (best < score) {
                            best = score;
                            reason = "剧场版名称匹配";
                        }
                        continue;
                    }
                }

                // 3. 用户只写了主标题，候选是正片且没有季数 → 第一季
                if (firstSeasonOnly(query, base, candidate, querySeason, platform)) {
                    if (best < 94) {
                        best = 94;
                        reason = "第一季名称匹配";
                    }
                    continue;
                }

                // 3. 前缀 / 包含
                if (queryIsLongEnough && candidate.length() >= 2) {
                    if (candidate.startsWith(query) || candidate.startsWith(base)) {
                        int score = Math.min(query.length(), candidate.length()) >= 4 ? 88 : 86;
                        if (best < score) {
                            best = score;
                            reason = "名称开头匹配";
                        }
                        continue;
                    }
                    if (base.length() >= 2 && (candidate.contains(base) || base.contains(candidate))) {
                        int overlap = Math.min(candidate.length(), base.length());
                        int total = Math.max(candidate.length(), base.length());
                        int score = 68 + (int) (18.0 * overlap / total);
                        if (best < score) {
                            best = score;
                            reason = "名称包含匹配";
                        }
                        continue;
                    }
                }

                // 4. 近似拼写（错字、少一个字）
                if (query.length() >= 4) {
                    double similarity = 1 - distance(query, candidate) / (double) Math.max(query.length(), candidate.length());
                    if (similarity >= 0.72) {
                        int score = (int) (similarity * 74);
                        if (best < score) {
                            best = score;
                            reason = "名称相近，请确认";
                        }
                    }
                }
            }

            if (best == 0) {
                // 合集场景：同系列的剧场版即便篇名对不上，也要放进来供用户挑选
                if (collectionQuery && !collectionSeries.isBlank() && "剧场版".equals(platform)) {
                    boolean sameSeriesEntry = names.stream().map(AnimeTitleMatcher::normalize)
                            .anyMatch(n -> sharesSeries(n, collectionSeries));
                    if (sameSeriesEntry) {
                        matches.add(new Match(subject, 86, "合集中的一部剧场版，请选择具体篇章"));
                    }
                }
                continue;
            }

            // 中文名 + 外文名拼接：Bangumi 把中文名和外文名存成两个字段，
            // 用户往往写成「莉可丽丝 Friends are thieves of time.」。
            // 每个词只要能在「该作品的任意一个名字」里命中，就算完整匹配。
            if (best < 92 && !query.isBlank()) {
                List<String> tokens = splitTokens(title);
                if (tokens.size() >= 2) {
                    List<String> normalizedNames = names.stream()
                            .map(AnimeTitleMatcher::normalize)
                            .filter(n -> !n.isBlank())
                            .toList();
                    boolean everyTokenHit = tokens.stream().allMatch(token ->
                            normalizedNames.stream().anyMatch(n -> n.contains(token)));
                    if (everyTokenHit) {
                        best = Math.max(best, 95);
                        reason = "中文名与外文名匹配";
                    }
                }
            }

            // 季数必须一致：用户写了第二季，第一季不能因为「名字包含」压过它
            if (!querySeason.isEmpty()) {
                boolean sameSeason = names.stream().map(AnimeTitleMatcher::normalize)
                        .anyMatch(n -> n.contains(querySeason));
                // 只有「候选本身就是第一季」时才允许季数缺省；否则一律降权
                boolean isFirstSeasonEntry = primary.isBlank() || seasonToken(primary).isEmpty()
                        || "season1".equals(seasonToken(primary));
                boolean wantsFirst = "season1".equals(querySeason);
                if (!sameSeason && !(wantsFirst && isFirstSeasonEntry)) {
                    best = Math.min(best, 40);
                }
            }

            // 剧场版方向
            if (wantsMovie) {
                if ("剧场版".equals(platform)) {
                    // 用户明确要剧场版：剧场版优先，别再被 TV 版的同名正片压住
                    best = Math.min(100, Math.max(best, 82) + 10);
                    reason = best >= 100 ? "剧场版名称匹配" : reason;
                } else if (best >= 90) {
                    // 用户要剧场版，TV 正片降一档但仍保留为候选
                    best = Math.min(best, 88);
                }
            } else if ("剧场版".equals(platform)) {
                // 用户没写剧场版：同名剧场版保留在候选里，但不抢正片的位置
                boolean exactTitleMovie = names.stream()
                        .map(AnimeTitleMatcher::normalize)
                        .anyMatch(n -> n.equals(query) || n.equals(base));
                best = Math.min(best, exactTitleMovie ? 92 : 55);
            }

            // 合集：用户想看这一系列的多部剧场版，没有唯一正确答案，但候选应以剧场版为主
            boolean isCollection = title.contains("合集") || title.contains("总集篇") || title.contains("総集編");
            if (isCollection) {
                // 去掉「剧场版」「合集」后的系列名
                String series = normalize(stripDecorations(searchTerm(title)));
                boolean sameSeries = !series.isBlank() && series.length() >= 2
                        && names.stream().map(AnimeTitleMatcher::normalize)
                        .anyMatch(n -> n.contains(series));
                if ("剧场版".equals(platform)) {
                    best = sameSeries ? 90 : Math.max(best, 78);
                    if (best >= 78) reason = "合集中的一部剧场版，请选择具体篇章";
                } else {
                    // 合集场景：正片一律压在剧场版之下
                    best = sameSeries ? 72 : Math.min(best, 66);
                }
            }

            // 明显不是正片的条目（同人、短片、PV）降权，除非用户自己写了这些词
            String subjectText = subject.path("name_cn").asText("") + subject.path("name").asText("");
            if (SIDE_PIECE.matcher(subjectText).find() && !SIDE_PIECE.matcher(title).find()) {
                best = Math.min(best, 50);
            }

            // 平台加权：TV/WEB 正片更可能是用户要的
            if (isSerialPlatform(platform) && best >= 60 && best < 100) best += 3;

            // 搜索结果本身的顺序（Bangumi 的 match 排序已经很准）作为极小的并列破分
            if (best >= 60) best += Math.max(0, 5 - index) / 5;

            matches.add(new Match(subject, best, reason));
        }

        return matches.stream()
                .sorted(Comparator.comparingInt(Match::score).reversed()
                        .thenComparing(m -> m.subject().path("date").asText("9999"))
                        .thenComparing(m -> m.subject().path("id").asLong()))
                .limit(10)
                .toList();
    }

    /** 拿出全部可用于比较的名称：中文名、原名、各种别名。 */
    private static List<String> collectNames(JsonNode subject) {
        List<String> names = new ArrayList<>();
        String cn = subject.path("name_cn").asText("");
        String jp = subject.path("name").asText("");
        if (!cn.isBlank()) names.add(cn);
        if (!jp.isBlank()) names.add(jp);
        for (JsonNode item : subject.path("infobox")) {
            String key = item.path("key").asText("");
            if (List.of("别名", "中文名", "简体中文名", "英文名", "日文名", "原名").contains(key)) {
                JsonNode aliases = item.path("value");
                if (aliases.isArray()) {
                    for (JsonNode alias : aliases) {
                        String text = alias.path("v").asText("");
                        if (!text.isBlank()) names.add(text);
                    }
                } else if (aliases.isTextual() && !aliases.asText().isBlank()) {
                    names.add(aliases.asText());
                }
            }
        }
        return names;
    }

    /** TV / WEB 视为正片连载；OVA、剧场版、其他（同人短片等）不算。 */
    private static boolean isSerialPlatform(String platform) {
        return "TV".equals(platform) || "WEB".equals(platform);
    }

    /**
     * 判断两个标题是否属于同一系列：取最长公共子串，长度达到较短一方的 60% 即算同系列。
     *
     * <p>用于「吹响！上低音号剧场版合集」这类写法 —— 与「剧场版 吹响吧！上低音号～誓言的终章～」
     * 只差一个「吧」字，完整包含匹配会失败。
     */
    private static boolean sharesSeries(String candidate, String series) {
        if (candidate == null || series == null) return false;
        if (candidate.contains(series) || series.contains(candidate)) return true;
        int minLength = Math.min(candidate.length(), series.length());
        if (minLength < 2) return false;
        int longest = 0;
        for (int i = 0; i < series.length(); i++) {
            for (int j = i + longest + 1; j <= series.length(); j++) {
                if (candidate.contains(series.substring(i, j))) {
                    longest = j - i;
                } else {
                    break;
                }
            }
        }
        return longest >= Math.max(3, (int) Math.ceil(minLength * 0.6));
    }

    /**
     * 把标题拆成可比较的词：连续中文（≥2）与连续外文（≥2），用于跨字段拼接匹配。
     *
     * <p>先剥掉「剧场版 / 合集 / 总集篇」这类版本修饰，否则它们会和中文字干粘成一个
     * 过长的 token，导致任何候选都命中不了。
     */
    private static List<String> splitTokens(String title) {
        String cleaned = MOVIE.matcher(title).replaceAll(" ")
                .replaceAll("合集|总集篇|総集編|合集篇|特别篇|特別篇", " ")
                .replaceAll("\\s+", " ").trim();
        List<String> tokens = new ArrayList<>();
        var matcher = Pattern.compile("[\\p{IsHan}]{2,}|[A-Za-z][A-Za-z0-9 '.!\\-]{2,}").matcher(cleaned);
        while (matcher.find()) {
            String token = normalize(matcher.group());
            if (!token.isBlank()) tokens.add(token);
        }
        return tokens;
    }

    /** 用户只写了主标题（没有季数），候选是正片且没有季数 → 第一季。 */
    private static boolean firstSeasonOnly(String query, String base, String candidate,
                                           String querySeason, String platform) {
        if (!querySeason.isEmpty()) return false;
        if (!isSerialPlatform(platform)) return false;
        if (!candidate.startsWith(base)) return false;
        String candidateSeason = seasonToken(candidate);
        return candidateSeason.isEmpty() || "season1".equals(candidateSeason);
    }

    static String seasonToken(String value) {
        var matcher = Pattern.compile("season[0-9]+").matcher(value);
        return matcher.find() ? matcher.group() : "";
    }

    /**
     * 置信：能自动补全的门槛。
     *
     * <p>只要第一名本身是「名称完全匹配」（≥95 分），就可以直接采用：
     * 用户写的名字是对的，即使同系列还有其他季并列出现，取第一名也不会错。
     * 只有低分（包含匹配、近似拼写）才要求明显领先，避免张冠李戴。
     */
    static boolean confident(List<Match> matches) {
        if (matches.isEmpty()) return false;
        return confident(matches, null);
    }

    /**
     * 置信：能自动补全的门槛。
     *
     * @param query 用户原始输入；用于识别「合集」这类本身就没有唯一答案的写法，
     *              以及「同一季被切成前篇/后篇」这种需要用户亲自选的场景。
     */
    static boolean confident(List<Match> matches, String query) {
        if (matches.isEmpty()) return false;
        // 「合集」「总集篇」意味着用户想看多部，必须让用户自己挑具体篇章
        if (query != null && (query.contains("合集") || query.contains("总集篇") || query.contains("総集編"))) {
            return false;
        }
        Match first = matches.getFirst();
        if (first.score() < 86) return false;
        if (matches.size() == 1) return true;

        Match second = matches.get(1);
        // 「同名不同版本」（同一名字的 TV 与剧场版）是真歧义，必须让用户选
        String firstName = normalize(collectNames(first.subject()).isEmpty() ? ""
                : collectNames(first.subject()).getFirst());
        String secondName = normalize(collectNames(second.subject()).isEmpty() ? ""
                : collectNames(second.subject()).getFirst());
        boolean identicalName = !firstName.isBlank() && firstName.equals(secondName);
        if (identicalName) return false;

        // 分裂季（同一季再切成前篇 / 丧失篇 / 第2部分）：季数相同但篇名不同，
        // 说明光凭季数无法定位到唯一一集，必须让用户自己挑。
        String firstSeason = seasonToken(firstName);
        String secondSeason = seasonToken(secondName);
        if (!firstSeason.isEmpty() && firstSeason.equals(secondSeason)
                && !firstName.equals(secondName) && second.score() >= 90) {
            return false;
        }

        // 同系列的其他季 / 剧场版不构成歧义：用户写了第一季，第二季只是相关作品
        if (isSameSeries(first.subject(), second.subject())) {
            return true;
        }
        // 真正同名但不同作品：必须让用户自己确认
        if (second.score() >= 95 && first.score() - second.score() < 4) return false;
        return first.score() - second.score() >= 4;
    }

    /** 两条结果是否属于同一系列：任意一个名字互相包含即可。 */
    private static boolean isSameSeries(JsonNode a, JsonNode b) {
        List<String> left = collectNames(a).stream().map(AnimeTitleMatcher::normalize)
                .filter(n -> n.length() >= 3).toList();
        List<String> right = collectNames(b).stream().map(AnimeTitleMatcher::normalize)
                .filter(n -> n.length() >= 3).toList();
        for (String l : left) {
            for (String r : right) {
                if (l.contains(r) || r.contains(l)) return true;
            }
        }
        return false;
    }

    private static int distance(String left, String right) {
        int[] previous = new int[right.length() + 1];
        for (int j = 0; j <= right.length(); j++) previous[j] = j;
        for (int i = 1; i <= left.length(); i++) {
            int[] current = new int[right.length() + 1];
            current[0] = i;
            for (int j = 1; j <= right.length(); j++) {
                current[j] = Math.min(Math.min(current[j - 1] + 1, previous[j] + 1),
                        previous[j - 1] + (left.charAt(i - 1) == right.charAt(j - 1) ? 0 : 1));
            }
            previous = current;
        }
        return previous[right.length()];
    }
}
