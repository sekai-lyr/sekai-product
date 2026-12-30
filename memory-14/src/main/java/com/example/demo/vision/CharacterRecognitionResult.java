package com.example.demo.vision;

import java.util.ArrayList;
import java.util.List;

/**
 * 角色识别结果。
 *
 * <p>刻意把「识别」和「校验」分开表达：confidence 是模型自述的把握度，
 * verified 是工具层（AniList）真的查到了这个角色。两者都高才叫认出来了；
 * 只有 confidence 高而查不到，说明模型可能在编，调用方应该降级提示。
 */
public class CharacterRecognitionResult {

    /** 画面是否为动漫/游戏类（决定要不要走角色识别而不是普通物体描述）。 */
    private boolean animeArt;

    /** 图里识别出的角色，按把握度从高到低。 */
    private List<Character> characters = new ArrayList<>();

    /** recognized / uncertain / unknown —— 给调用方一眼看清结论。 */
    private String verdict = "unknown";

    /** 本次耗时（毫秒），便于观察双模型并行的代价。 */
    private long elapsedMs;

    /** 参与了投票的模型，出问题时能看出是哪个模型挂掉或乱答。 */
    private List<String> modelVotes = new ArrayList<>();

    /** 是否触发了「二次裁决」（第三意见模型 + 换问法复核）。 */
    private boolean readjudicated;

    /** 多模型一致率：主要角色上「同意票 / 总权重」。1.0 表示全票通过。 */
    private double agreement;

    /** 一致率分级：single / unanimous / majority / split。 */
    private String validation;

    public static class Character {
        private String name;
        private String nameEn;
        private String series;
        private double confidence;
        /** AniList 上确实存在同名角色。 */
        private boolean verified;
        /** AniList 返回的规范名，可能与模型给的中文名不同。 */
        private String anilistName;
        /** 两个模型都独立认成了同一个角色。 */
        private boolean agreedByBothModels;
        private String evidence;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getNameEn() { return nameEn; }
        public void setNameEn(String nameEn) { this.nameEn = nameEn; }
        public String getSeries() { return series; }
        public void setSeries(String series) { this.series = series; }
        public double getConfidence() { return confidence; }
        public void setConfidence(double confidence) { this.confidence = confidence; }
        public boolean isVerified() { return verified; }
        public void setVerified(boolean verified) { this.verified = verified; }
        public String getAnilistName() { return anilistName; }
        public void setAnilistName(String anilistName) { this.anilistName = anilistName; }
        public boolean isAgreedByBothModels() { return agreedByBothModels; }
        public void setAgreedByBothModels(boolean v) { this.agreedByBothModels = v; }
        public String getEvidence() { return evidence; }
        public void setEvidence(String evidence) { this.evidence = evidence; }
    }

    public boolean isAnimeArt() { return animeArt; }
    public void setAnimeArt(boolean animeArt) { this.animeArt = animeArt; }
    public List<Character> getCharacters() { return characters; }
    public void setCharacters(List<Character> characters) { this.characters = characters; }
    public String getVerdict() { return verdict; }
    public void setVerdict(String verdict) { this.verdict = verdict; }
    public long getElapsedMs() { return elapsedMs; }
    public void setElapsedMs(long elapsedMs) { this.elapsedMs = elapsedMs; }
    public List<String> getModelVotes() { return modelVotes; }
    public void setModelVotes(List<String> modelVotes) { this.modelVotes = modelVotes; }
    public boolean isReadjudicated() { return readjudicated; }
    public void setReadjudicated(boolean readjudicated) { this.readjudicated = readjudicated; }
    public double getAgreement() { return agreement; }
    public void setAgreement(double agreement) { this.agreement = agreement; }
    public String getValidation() { return validation; }
    public void setValidation(String validation) { this.validation = validation; }
}
