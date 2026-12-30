package com.sekai.learn.service;

import java.util.List;
import java.util.Map;

public interface DailyTaskService {
    List<Map<String, Object>> getTodayTasks(Long userId);
}
