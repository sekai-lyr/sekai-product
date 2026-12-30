package com.sekai.song.model;

import java.util.List;
import java.util.Locale;

public final class StageModes {
    private StageModes() {}
    public static final String PATTERN = "disc|lyrics|folia-classic|folia|folia-(sonnet|tempera|lumiere|luminous|cadenza|partita|fume|tilt|claddagh|monet|pendolo|cappella|diorama|still)|derived-(stars|fold|sea|dialogue|gather|press|eclipse|loom|piano|telegram|petal|ribbon|split|orbit|cutout|vinyl|ticker|rain|prism|seal|pulse|fans|film|bloom|stairs|radar|tiles|brush|tide|comet|iris|confetti)";
    public static final List<String> ALL = List.of("disc", "lyrics", "folia-classic", "folia",
            "folia-sonnet", "folia-tempera", "folia-lumiere", "folia-luminous", "folia-cadenza",
            "folia-partita", "folia-fume", "folia-tilt", "folia-claddagh", "folia-monet",
            "folia-pendolo", "folia-cappella", "folia-diorama", "folia-still",
            "derived-stars", "derived-fold", "derived-sea", "derived-dialogue", "derived-gather", "derived-press",
            "derived-eclipse", "derived-loom", "derived-piano", "derived-telegram", "derived-petal",
            "derived-ribbon", "derived-split", "derived-orbit", "derived-cutout", "derived-vinyl",
            "derived-ticker", "derived-rain", "derived-prism", "derived-seal", "derived-pulse",
            "derived-fans", "derived-film", "derived-bloom", "derived-stairs", "derived-radar",
            "derived-tiles", "derived-brush", "derived-tide", "derived-comet", "derived-iris",
            "derived-confetti");
    public static String normalize(String mode) {
        String value = mode == null ? "disc" : mode.toLowerCase(Locale.ROOT);
        return ALL.contains(value) ? value : "disc";
    }
}
