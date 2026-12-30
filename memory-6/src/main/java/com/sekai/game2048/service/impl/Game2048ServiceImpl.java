package com.sekai.game2048.service.impl;

import com.sekai.game2048.dataobject.Sekai2048GameRecordDO;
import com.sekai.game2048.mapper.Sekai2048GameRecordMapper;
import com.sekai.game2048.model.GameDashboard;
import com.sekai.game2048.model.GameRecord;
import com.sekai.game2048.model.GameStats;
import com.sekai.game2048.model.Result;
import com.sekai.game2048.model.SaveGameRequest;
import com.sekai.game2048.service.Game2048Service;
import com.sekai.game2048.util.CharacterCatalog;
import jakarta.annotation.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

@Service
public class Game2048ServiceImpl implements Game2048Service {

    private static final int MIN_BOARD_SIZE = 4;
    private static final int MAX_BOARD_SIZE = 5;
    private static final int MAX_TILE_VALUE = 65536;
    private static final int MAX_SCORE = 50_000_000;
    private static final int MAX_MOVES = 1_000_000;
    private static final int MAX_DURATION_SECONDS = 7 * 24 * 60 * 60;
    private static final int MAX_BOARD_STATE_LENGTH = 32_000;
    private static final int COMBO_MULTIPLIER_LIMIT = 9;
    private static final int SCORE_GRACE = 2_000;

    @Resource
    private Sekai2048GameRecordMapper gameRecordMapper;

    @Resource
    private JsonMapper jsonMapper;

    @Override
    public GameDashboard buildDashboard(Long userId) {
        GameDashboard dashboard = new GameDashboard();
        dashboard.setBestRecord(convert(gameRecordMapper.selectBestByUserId(userId)));
        dashboard.setMyRecords(convertList(gameRecordMapper.selectRecentByUserId(userId, 8)));
        dashboard.setLeaderboard(listLeaderboard());
        dashboard.setPlayCount(gameRecordMapper.countByUserId(userId));
        return dashboard;
    }

    @Override
    @Transactional
    public Result<GameRecord> saveRecord(Long userId, String nickName, SaveGameRequest request) {
        if (userId == null) {
            return Result.fail("请先登录");
        }
        if (request == null || request.getScore() == null || request.getMaxTile() == null) {
            return Result.fail("游戏数据不完整");
        }

        int score = request.getScore();
        int maxTile = request.getMaxTile();
        int moveCount = defaultNumber(request.getMoveCount());
        int durationSeconds = defaultNumber(request.getDurationSeconds());
        if (score < 0 || score > MAX_SCORE) {
            return Result.fail("分数异常");
        }
        if (maxTile < 2 || maxTile > MAX_TILE_VALUE || !isPowerOfTwo(maxTile)) {
            return Result.fail("方块数据异常");
        }
        if (moveCount > MAX_MOVES || durationSeconds > MAX_DURATION_SECONDS) {
            return Result.fail("对局数据异常");
        }

        BoardCheck boardCheck = validateBoard(request.getBoardState());
        if (!boardCheck.valid()) {
            return Result.fail(boardCheck.message());
        }
        if (maxTile != boardCheck.maxTile()) {
            return Result.fail("方块数据与棋盘不一致");
        }
        if (score > boardCheck.maxScore()) {
            return Result.fail("分数与棋盘不一致");
        }

        Sekai2048GameRecordDO record = new Sekai2048GameRecordDO();
        record.setUserId(userId);
        record.setNickName(nickName);
        record.setScore(score);
        record.setMaxTile(maxTile);
        record.setMaxCharacter(CharacterCatalog.nameFor(maxTile));
        record.setMoveCount(moveCount);
        record.setDurationSeconds(durationSeconds);
        record.setBoardState(boardCheck.boardState());

        int inserted = gameRecordMapper.insert(record);
        if (inserted <= 0 || record.getId() == null) {
            return Result.fail("保存失败");
        }
        return Result.ok(record.convertToModel(), "成绩已保存");
    }

    @Override
    public List<GameRecord> listLeaderboard() {
        return convertList(gameRecordMapper.selectLeaderboard(10));
    }

    @Override
    public GameStats getStats(Long userId) {
        GameStats stats = gameRecordMapper.selectStatsByUserId(userId);
        if (stats == null) {
            stats = new GameStats();
        }
        GameRecord best = convert(gameRecordMapper.selectBestByUserId(userId));
        if (best != null) {
            stats.setBestCharacter(best.getMaxCharacter());
        }
        String favorite = gameRecordMapper.selectFavoriteCharacterByUserId(userId);
        stats.setFavoriteCharacter(trimToDefault(favorite, "None yet"));
        if (stats.getBestCharacter() == null) {
            stats.setBestCharacter("None yet");
        }
        return stats;
    }

    @Override
    public GameRecord getBestRecord(Long userId) {
        return convert(gameRecordMapper.selectBestByUserId(userId));
    }

    @Override
    public List<GameRecord> listMyRecords(Long userId, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 50));
        return convertList(gameRecordMapper.selectRecentByUserId(userId, safeLimit));
    }

    private BoardCheck validateBoard(String boardState) {
        if (boardState == null || boardState.isBlank()) {
            return BoardCheck.invalid("缺少棋盘数据");
        }
        String trimmed = boardState.trim();
        if (trimmed.length() > MAX_BOARD_STATE_LENGTH) {
            return BoardCheck.invalid("棋盘数据过大");
        }
        List<List<Integer>> rows;
        try {
            rows = jsonMapper.readValue(trimmed, new TypeReference<List<List<Integer>>>() {
            });
        } catch (JacksonException error) {
            return BoardCheck.invalid("棋盘数据格式错误");
        }
        if (rows == null || rows.size() < MIN_BOARD_SIZE || rows.size() > MAX_BOARD_SIZE) {
            return BoardCheck.invalid("棋盘尺寸异常");
        }
        int size = rows.size();
        int maxTile = 0;
        long scoreBound = 0;
        boolean hasTile = false;
        for (List<Integer> row : rows) {
            if (row == null || row.size() != size) {
                return BoardCheck.invalid("棋盘数据格式错误");
            }
            for (Integer value : row) {
                if (value == null || value < 0 || value > MAX_TILE_VALUE) {
                    return BoardCheck.invalid("棋盘数据异常");
                }
                if (value == 0) {
                    continue;
                }
                if (!isPowerOfTwo(value)) {
                    return BoardCheck.invalid("棋盘数据异常");
                }
                hasTile = true;
                maxTile = Math.max(maxTile, value);
                int exponent = Integer.numberOfTrailingZeros(value);
                scoreBound += (long) value * Math.max(0, exponent - 1);
            }
        }
        if (!hasTile) {
            return BoardCheck.invalid("棋盘数据为空");
        }
        long maxScore = Math.min(MAX_SCORE, scoreBound * COMBO_MULTIPLIER_LIMIT + SCORE_GRACE);
        return new BoardCheck(true, "ok", maxTile, maxScore, trimmed);
    }

    private boolean isPowerOfTwo(int value) {
        return value > 0 && (value & (value - 1)) == 0;
    }

    private Integer defaultNumber(Integer value) {
        return value == null ? 0 : Math.max(0, value);
    }

    private String trimToDefault(String value, String defaultValue) {
        if (value == null) {
            return defaultValue;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? defaultValue : trimmed;
    }

    private GameRecord convert(Sekai2048GameRecordDO recordDO) {
        return recordDO == null ? null : recordDO.convertToModel();
    }

    private List<GameRecord> convertList(List<Sekai2048GameRecordDO> records) {
        return records.stream().map(Sekai2048GameRecordDO::convertToModel).toList();
    }

    private record BoardCheck(boolean valid, String message, int maxTile, long maxScore, String boardState) {

        static BoardCheck invalid(String message) {
            return new BoardCheck(false, message, 0, 0L, null);
        }
    }
}
