package com.example.wordlearning.util;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class AnswerJudgeUtilTest {
    @Test
    void acceptsOneCompleteMeaningFromMultipleAnswers() {
        assertThat(AnswerJudgeUtil.isCorrect("多方面的", "各种各样的；多方面的")).isTrue();
        assertThat(AnswerJudgeUtil.isCorrect("各种各样的", "各种各样的；多方面的")).isTrue();
    }

    @Test
    void rejectsPartialMeaning() {
        assertThat(AnswerJudgeUtil.isCorrect("方面的", "各种各样的；多方面的")).isFalse();
        assertThat(AnswerJudgeUtil.isCorrect("多种", "各种各样的；多方面的")).isFalse();
    }

    @Test
    void ignoresPunctuationAndPartOfSpeechPrefix() {
        assertThat(AnswerJudgeUtil.isCorrect("n. 多方面的。", "各种各样的；多方面的")).isTrue();
        assertThat(AnswerJudgeUtil.splitAndNormalize("名词 多方面的；形容词 多样的"))
                .containsExactlyInAnyOrder("多方面的", "多样的");
    }

    @Test
    void blankAnswersAreRejected() {
        assertThat(AnswerJudgeUtil.isCorrect(null, "多方面的")).isFalse();
        assertThat(AnswerJudgeUtil.isCorrect("", "多方面的")).isFalse();
        assertThat(AnswerJudgeUtil.isCorrect("   ", "多方面的")).isFalse();
        assertThat(AnswerJudgeUtil.isCorrect("多方面的", null)).isFalse();
    }
}
