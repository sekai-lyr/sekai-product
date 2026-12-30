package com.sekai.learn.util;

/**
 * 经验/等级统一公式（前后端同源）。
 * 到达 L 级所需的累计经验：threshold(L) = 100 * L * (L - 1) / 2
 * 例：L1=0, L2=100, L3=300, L4=600, L5=1000 ...
 * 当前等级内经验 = exp - threshold(level)
 * 升到下一级还需的经验 = 100 * level
 */
public final class LevelUtil {

    private LevelUtil() {
    }

    public static int thresholdForLevel(int level) {
        if (level <= 1) {
            return 0;
        }
        return 100 * level * (level - 1) / 2;
    }

    public static int levelForExp(int exp) {
        if (exp <= 0) {
            return 1;
        }
        int level = 1;
        while (thresholdForLevel(level + 1) <= exp) {
            level++;
        }
        return level;
    }

    public static int expIntoLevel(int exp) {
        int level = levelForExp(exp);
        return exp - thresholdForLevel(level);
    }

    public static int expToNextLevel(int level) {
        return 100 * Math.max(level, 1);
    }
}
