package com.example.demo.ai;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class AssistantKnowledgeServiceTest {
    @TempDir Path directory;

    @Test
    void freshConversationCanRetrieveSourcedDocumentsWithoutEmbeddingOrHistory() throws Exception {
        var knowledge = new AssistantKnowledgeService(directory.toString());
        assertThat(knowledge.counts()).containsEntry("anime", 5);
        assertThat(knowledge.counts().get("plant")).isGreaterThanOrEqualTo(5);
        assertThat(knowledge.context("anime", "葬送的芙莉莲是什么故事"))
                .contains("魔王", "https://frieren-anime.jp/intro/", "2026-11-13");
        assertThat(knowledge.context("plant", "龟背竹对猫安全吗"))
                .contains("Monstera deliciosa", "aspca.org");
        assertThat(knowledge.search("plant", "葬送的芙莉莲" )).isEmpty();
        assertThat(knowledge.search("anime", "龟背竹对猫安全吗")).isEmpty();
        assertThat(knowledge.search("anime", "量子隧穿方程")).isEmpty();
    }

    @Test
    void externalDocumentsSurviveReloadAndStayInTheirOwnLibrary() throws Exception {
        Files.createDirectories(directory.resolve("anime"));
        Files.writeString(directory.resolve("anime/custom.json"), """
                [{"id":"my-reference","title":"独立测试资料","keywords":["星辰档案"],
                "content":"参考资料不会来自聊天","source":"https://example.org/reference","verifiedOn":"2026-11-13",
                "reviewStatus":"community-import"}]
                """);
        var first = new AssistantKnowledgeService(directory.toString());
        var reloaded = new AssistantKnowledgeService(directory.toString());
        assertThat(first.context("anime", "星辰档案")).contains("参考资料不会来自聊天");
        assertThat(first.context("anime", "星辰档案")).contains("未逐条核验").doesNotContain("核验日期：");
        assertThat(reloaded.search("anime", "星辰档案")).hasSize(1);
        assertThat(reloaded.search("plant", "星辰档案")).isEmpty();
    }

    @Test
    void shortLatinAliasDoesNotMatchInsideAnUnrelatedAnimeName() throws Exception {
        Files.createDirectories(directory.resolve("anime"));
        Files.writeString(directory.resolve("anime/aliases.json"), """
                [{"id":"unrelated","title":"Other anime","keywords":["ri","no"],
                "content":"Unrelated work","source":"https://example.org/other","verifiedOn":"2026-11-13"}]
                """);
        var knowledge = new AssistantKnowledgeService(directory.toString());
        assertThat(knowledge.search("anime", "Sousou no Frieren"))
                .extracting(hit -> hit.document().id()).doesNotContain("unrelated");
    }

    @Test
    void shortenedChineseQueryStillFindsTheFullAlias() throws Exception {
        Files.createDirectories(directory.resolve("anime"));
        Files.writeString(directory.resolve("anime/alias.json"), """
                [{"id":"frieren","title":"Sousou no Frieren","keywords":["葬送的芙莉莲","葬送的芙莉蓮","Frieren"],
                "content":"作品：Sousou no Frieren；标签：冒险、奇幻。","source":"https://example.org/frieren",
                "verifiedOn":"2026-11-13"}]
                """);
        var knowledge = new AssistantKnowledgeService(directory.toString());
        assertThat(knowledge.search("anime", "芙莉莲")).extracting(hit -> hit.document().id()).contains("frieren");
        assertThat(knowledge.search("anime", "芙莉蓮")).extracting(hit -> hit.document().id()).contains("frieren");
    }

    @Test
    void simplifiedQueryMatchesTraditionalTitleAndBody() throws Exception {
        Files.createDirectories(directory.resolve("travel"));
        Files.writeString(directory.resolve("travel/taipei.json"), """
                [{"id":"taipei","title":"臺北","keywords":["臺北"],
                "content":"臺北是臺灣的首都，捷運與公車發達；觀光以夜市與博物館為主。",
                "source":"https://example.org/taipei","verifiedOn":"2026-11-13"}]
                """);
        var knowledge = new AssistantKnowledgeService(directory.toString());
        assertThat(knowledge.search("travel", "台北")).extracting(hit -> hit.document().id()).contains("taipei");
        assertThat(knowledge.search("travel", "台北有什么好玩的夜市"))
                .extracting(hit -> hit.document().id()).contains("taipei");
    }

    @Test
    void longGuidesAreExcerptedInsteadOfInjectedWhole() throws Exception {
        Files.createDirectories(directory.resolve("travel"));
        String body = "无关段落。\n".repeat(400);
        Files.writeString(directory.resolve("travel/long.json"), """
                [{"id":"long","title":"世界遗产名录","keywords":["世界遗产"],
                "content":"%s特色段落：澳门历史城区包含妈阁庙与大三巴牌坊。\n%s",
                "source":"https://example.org/long","verifiedOn":"2026-11-13"}]
                """.formatted(body, body));
        var knowledge = new AssistantKnowledgeService(directory.toString());
        String context = knowledge.context("travel", "澳门历史城区有哪些建筑");
        assertThat(context).contains("大三巴").hasSizeLessThan(4500);
    }

    @Test
    void optionalRerankerCanReorderLexicalCandidates() throws Exception {
        Files.createDirectories(directory.resolve("anime"));
        Files.writeString(directory.resolve("anime/two.json"), """
                [{"id":"strong","title":"星辰档案","keywords":["星辰档案"],"content":"星辰档案主线资料。",
                "source":"https://example.org/a","verifiedOn":"2026-11-13"},
                 {"id":"weak","title":"Other","keywords":["星辰档案"],"content":"另一条也提到星辰档案的条目。",
                "source":"https://example.org/b","verifiedOn":"2026-11-13"}]
                """);
        var lexical = new AssistantKnowledgeService(directory.toString());
        assertThat(lexical.search("anime", "星辰档案")).extracting(hit -> hit.document().id()).startsWith("strong");

        KnowledgeReranker reversing = new KnowledgeReranker() {
            @Override
            public List<AssistantKnowledgeService.Hit> rerank(String query, List<AssistantKnowledgeService.Hit> candidates) {
                var copy = new java.util.ArrayList<>(candidates);
                java.util.Collections.reverse(copy);
                return copy;
            }

            @Override
            public boolean available() { return true; }
        };
        var semantic = new AssistantKnowledgeService(directory.toString(), "", reversing);
        assertThat(semantic.search("anime", "星辰档案")).extracting(hit -> hit.document().id()).startsWith("weak");
    }

    @Test
    void nonCommercialLicenseCanBeBlockedForCommercialDeployment() throws Exception {
        Files.createDirectories(directory.resolve("plant"));
        Files.writeString(directory.resolve("plant/cc.json"), """
                [{"id":"cc","title":"广东万年青","keywords":["广东万年青"],"content":"耐阴观叶植物。",
                "source":"https://example.org/cc","verifiedOn":"2026-11-13","license":"CC-BY-NC-SA-4.0"}]
                """);
        int all = new AssistantKnowledgeService(directory.toString()).counts().get("plant");
        int commercial = new AssistantKnowledgeService(directory.toString(), "CC-BY-NC-SA-4.0").counts().get("plant");
        assertThat(all - commercial).isEqualTo(1);  // 只剔掉这一条非商用许可的语料
    }
}
