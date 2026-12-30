-- ============================================================
-- Sekai 商城 v5 安全升级
-- 1) 扩宽密码列以容纳 BCrypt 哈希（固定 60 字符）
-- 2) 历史明文密码无需手动迁移：下次登录成功时会自动升级为 BCrypt
-- 用法：
--   mysql -u root -p --default-character-set=utf8mb4 sekai_friend < data-build/upgrade-v5-security.sql
-- ============================================================

ALTER TABLE ykd_ebusiness_user
    MODIFY COLUMN `password` VARCHAR(100) NOT NULL COMMENT '密码（BCrypt 哈希）';
