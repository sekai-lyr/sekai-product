package com.sekai.game2048.util;

import java.util.Map;

public final class CharacterCatalog {

    private static final Map<Integer, String> CHARACTERS = Map.ofEntries(
            Map.entry(2, "蕾姆"),
            Map.entry(4, "拉姆"),
            Map.entry(8, "爱蜜莉雅"),
            Map.entry(16, "碧翠丝"),
            Map.entry(32, "菲鲁特"),
            Map.entry(64, "菲利克斯"),
            Map.entry(128, "库珥修"),
            Map.entry(256, "安娜塔西亚"),
            Map.entry(512, "普莉希拉"),
            Map.entry(1024, "艾姬多娜"),
            Map.entry(2048, "莱因哈鲁特"),
            Map.entry(4096, "菜月昴")
    );

    private CharacterCatalog() {
    }

    public static String nameFor(int tileValue) {
        if (tileValue >= 4096) {
            return CHARACTERS.get(4096);
        }
        return CHARACTERS.getOrDefault(tileValue, "Mystery Character");
    }
}
