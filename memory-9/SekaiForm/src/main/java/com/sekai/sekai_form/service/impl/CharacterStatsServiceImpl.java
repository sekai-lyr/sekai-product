package com.sekai.sekai_form.service.impl;

import com.sekai.sekai_form.dataobject.CharacterStatsDO;
import com.sekai.sekai_form.dataobject.SekaiFormCharacterDO;
import com.sekai.sekai_form.mapper.SekaiFormCharacterMapper;
import com.sekai.sekai_form.service.CharacterStatsService;
import org.springframework.stereotype.Service;

@Service
public class CharacterStatsServiceImpl implements CharacterStatsService {
    private final SekaiFormCharacterMapper characterMapper;

    public CharacterStatsServiceImpl(SekaiFormCharacterMapper characterMapper) {
        this.characterMapper = characterMapper;
    }

    @Override
    public CharacterStatsDO getStats(Long characterId) {
        SekaiFormCharacterDO character = characterMapper.findById(characterId);
        if (character == null) return defaults(characterId);
        CharacterStatsDO stats = new CharacterStatsDO();
        stats.setCharacterId(characterId);
        stats.setLevel(character.getLevel() == null ? 1 : character.getLevel());
        stats.setExp(character.getExp() == null ? 0 : character.getExp());
        stats.setHp(character.getHp() == null ? 100 : character.getHp());
        stats.setAtk(character.getAtk() == null ? 20 : character.getAtk());
        stats.setDef(character.getDef() == null ? 10 : character.getDef());
        stats.setFreePoints(character.getFreePoints() == null ? 0 : character.getFreePoints());
        stats.setAffection(character.getAffection() == null ? 0 : character.getAffection());
        stats.setUpdateTime(character.getUpdateTime());
        return stats;
    }

    private static CharacterStatsDO defaults(Long characterId) {
        CharacterStatsDO stats = new CharacterStatsDO();
        stats.setCharacterId(characterId);
        stats.setLevel(1);
        stats.setExp(0);
        stats.setHp(100);
        stats.setAtk(20);
        stats.setDef(10);
        stats.setFreePoints(0);
        stats.setAffection(0);
        return stats;
    }

    @Override
    public void initStats(SekaiFormCharacterDO character) {
        character.setLevel(1); character.setExp(0); character.setHp(100); character.setAtk(20); character.setDef(10);
        character.setFreePoints(0);
    }

    @Override
    public void updateStats(SekaiFormCharacterDO character) { /* stats are on character DO directly */ }

    @Override
    public void gainExp(SekaiFormCharacterDO character, int exp) {
        int current = character.getExp() != null ? character.getExp() : 0;
        int level = character.getLevel() != null ? character.getLevel() : 1;
        current += exp;
        int needed = level * 100;
        while (current >= needed) {
            current -= needed; level++;
            character.setLevel(level); character.setFreePoints((character.getFreePoints() != null ? character.getFreePoints() : 0) + 3);
            needed = level * 100;
        }
        character.setExp(current);
    }

    @Override
    public boolean allocatePoint(SekaiFormCharacterDO character, String stat) {
        int pts = character.getFreePoints() != null ? character.getFreePoints() : 0;
        if (pts <= 0) return false;
        character.setFreePoints(pts - 1);
        switch (stat.toUpperCase()) {
            case "HP": character.setHp((character.getHp() != null ? character.getHp() : 100) + 10); break;
            case "ATK": character.setAtk((character.getAtk() != null ? character.getAtk() : 20) + 5); break;
            case "DEF": character.setDef((character.getDef() != null ? character.getDef() : 10) + 3); break;
            default: return false;
        }
        return true;
    }

    @Override
    public void resetStats(SekaiFormCharacterDO character) {
        character.setLevel(1); character.setExp(0); character.setFreePoints(0);
        character.setHp(100); character.setAtk(20); character.setDef(10);
        character.setAffection(0);
    }
}