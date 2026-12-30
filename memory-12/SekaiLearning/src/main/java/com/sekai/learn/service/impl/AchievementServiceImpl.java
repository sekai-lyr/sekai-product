package com.sekai.learn.service.impl;

import com.sekai.learn.dataobject.SekaiLearnCoinLogDO;
import com.sekai.learn.dataobject.SekaiLearnUserAchievementDO;
import com.sekai.learn.dataobject.SekaiLearnUserDO;
import com.sekai.learn.mapper.*;
import com.sekai.learn.model.Achievement;
import com.sekai.learn.service.AchievementService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class AchievementServiceImpl implements AchievementService {

    @Autowired
    private SekaiLearnAchievementMapper achievementMapper;

    @Autowired
    private SekaiLearnStudyRecordMapper studyRecordMapper;

    @Autowired
    private SekaiLearnUserMapper userMapper;

    @Autowired
    private SekaiLearnUserProgressMapper progressMapper;

    @Autowired
    private SekaiLearnCreationMapper creationMapper;

    @Autowired
    private SekaiLearnLikeMapper likeMapper;

    @Autowired
    private SekaiLearnCoinLogMapper coinLogMapper;

    @Override
    public List<Achievement> getAllAchievements() {
        return achievementMapper.findAllEnabled();
    }

    @Override
    public List<Map<String, Object>> getUserAchievements(Long userId) {
        List<Achievement> allAchievements = achievementMapper.findAllEnabled();
        List<SekaiLearnUserAchievementDO> userAchievements = achievementMapper.findByUserId(userId);

        Set<String> unlockedIds = userAchievements.stream()
            .map(SekaiLearnUserAchievementDO::getAchievementId)
            .collect(Collectors.toSet());

        return allAchievements.stream().map(ach -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", ach.getId());
            map.put("name", ach.getName());
            map.put("description", ach.getDescription());
            map.put("icon", ach.getIcon());
            map.put("category", ach.getCategory());
            map.put("rewardCoins", ach.getRewardCoins());
            map.put("unlocked", unlockedIds.contains(ach.getId()));
            return map;
        }).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void checkAndUnlock(Long userId) {
        List<Achievement> allAchievements = achievementMapper.findAllEnabled();
        SekaiLearnUserDO user = userMapper.findById(userId);
        if (user == null) {
            return;
        }

        int completedLessons = progressMapper.countCompletedByUserId(userId);
        int streakDays = user.getStreakDays() == null ? 0 : user.getStreakDays();
        int creationCount = creationMapper.countByUserId(userId);
        int likesReceived = likeMapper.countReceivedByUserId(userId);

        for (Achievement ach : allAchievements) {
            if (achievementMapper.existsByUserIdAndAchievementId(userId, ach.getId()) > 0) {
                continue;
            }

            String category = ach.getCategory() == null ? "" : ach.getCategory();
            int required = ach.getRequiredValue() == null ? 0 : ach.getRequiredValue();
            boolean shouldUnlock = switch (category) {
                case "reading" -> completedLessons >= required;
                case "streak" -> streakDays >= required;
                case "creation" -> creationCount >= required;
                case "social" -> likesReceived >= required;
                default -> false;
            };

            if (!shouldUnlock) {
                continue;
            }

            SekaiLearnUserAchievementDO uaDO = new SekaiLearnUserAchievementDO();
            uaDO.setUserId(userId);
            uaDO.setAchievementId(ach.getId());
            achievementMapper.insertUserAchievement(uaDO);

            int reward = ach.getRewardCoins() == null ? 0 : ach.getRewardCoins();
            if (reward > 0) {
                int newCoins = (user.getCoins() == null ? 0 : user.getCoins()) + reward;
                userMapper.updateCoins(userId, newCoins);
                user.setCoins(newCoins);

                SekaiLearnCoinLogDO log = new SekaiLearnCoinLogDO();
                log.setUserId(userId);
                log.setAmount(reward);
                log.setReason("解锁成就：" + ach.getName());
                coinLogMapper.insert(log);
            }
        }
    }
}
