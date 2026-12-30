package com.sekai.sekai_form.service;

import com.sekai.sekai_form.dataobject.Live2DModelDO;
import com.sekai.sekai_form.dataobject.SekaiFormCharacterDO;
import com.sekai.sekai_form.dataobject.SekaiFormUserDO;
import com.sekai.sekai_form.mapper.Live2DModelMapper;
import com.sekai.sekai_form.mapper.SekaiFormCharacterMapper;
import com.sekai.sekai_form.mapper.SekaiFormUserMapper;
import org.springframework.stereotype.Service;

/**
 * Keeps a one-to-one relationship between a Live2D model and its Character stats row,
 * so the frontend can read the real character id instead of hardcoding one.
 */
@Service
public class Live2DCharacterBindingService {
    private static final String DEMO_USER = "sekai";
    private final Live2DModelMapper modelMapper;
    private final SekaiFormCharacterMapper characterMapper;
    private final SekaiFormUserMapper userMapper;

    public Live2DCharacterBindingService(Live2DModelMapper modelMapper,
                                         SekaiFormCharacterMapper characterMapper,
                                         SekaiFormUserMapper userMapper) {
        this.modelMapper = modelMapper;
        this.characterMapper = characterMapper;
        this.userMapper = userMapper;
    }

    public void ensureAll() {
        for (Live2DModelDO model : modelMapper.listAll()) bind(model);
    }

    public Live2DModelDO bind(Live2DModelDO model) {
        if (model == null) return null;
        if (model.getCharacterId() != null && characterMapper.findById(model.getCharacterId()) != null) {
            return model;
        }
        Long userId = resolveUserId();
        if (userId == null) return model;
        SekaiFormCharacterDO character = new SekaiFormCharacterDO();
        character.setUserId(userId);
        character.setName(displayName(model));
        character.setDescription("DivaStage Live2D 角色");
        character.setModelType("live2d");
        character.setModelPath(model.getModelPath());
        character.setSatiety(50);
        character.setMood(50);
        character.setAffection(0);
        character.setLevel(1);
        character.setExp(0);
        character.setFreePoints(0);
        character.setHp(100);
        character.setAtk(20);
        character.setDef(10);
        characterMapper.insert(character);
        model.setCharacterId(character.getId());
        modelMapper.update(model);
        return model;
    }

    public void unbind(Live2DModelDO model) {
        if (model == null || model.getCharacterId() == null) return;
        characterMapper.deleteById(model.getCharacterId());
    }

    private Long resolveUserId() {
        SekaiFormUserDO user = userMapper.findByUserName(DEMO_USER);
        return user == null ? null : user.getId();
    }

    private static String displayName(Live2DModelDO model) {
        String value = model.getDisplayName();
        if (value != null && !value.isBlank()) return value;
        return model.getModelName() == null ? "Live2D 角色" : model.getModelName();
    }
}
