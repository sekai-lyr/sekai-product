package com.sekai.learn.service.impl;

import com.sekai.learn.mapper.SekaiLearnCreationMapper;
import com.sekai.learn.mapper.SekaiLearnQuizAttemptMapper;
import com.sekai.learn.mapper.SekaiLearnUserProgressMapper;
import com.sekai.learn.service.DailyTaskService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DailyTaskServiceImpl implements DailyTaskService {

    @Autowired
    private SekaiLearnUserProgressMapper progressMapper;

    @Autowired
    private SekaiLearnQuizAttemptMapper quizAttemptMapper;

    @Autowired
    private SekaiLearnCreationMapper creationMapper;

    @Override
    public List<Map<String, Object>> getTodayTasks(Long userId) {
        int lessonsToday = progressMapper.countCompletedToday(userId);
        int quizzesToday = quizAttemptMapper.countPassedToday(userId);
        int creationsToday = creationMapper.countTodayByUserId(userId);

        List<Map<String, Object>> tasks = new ArrayList<>();
        tasks.add(task("🎓", "完成一节课", 10, lessonsToday >= 1));
        tasks.add(task("📝", "通过一次测验", 15, quizzesToday >= 1));
        tasks.add(task("✍️", "发布一篇创作", 0, creationsToday >= 1));
        return tasks;
    }

    private Map<String, Object> task(String icon, String title, int reward, boolean done) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("icon", icon);
        map.put("title", title);
        map.put("reward", reward);
        map.put("done", done);
        return map;
    }
}
