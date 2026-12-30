-- Legacy manual bootstrap script.
-- New deployments should let Flyway apply src/main/resources/db/migration/V1__init.sql.
CREATE DATABASE IF NOT EXISTS sekai_friend
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_general_ci;

USE sekai_friend;

CREATE TABLE IF NOT EXISTS sekai_memory_book_user (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '用户ID',
    username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名，用于登录',
    password VARCHAR(100) NOT NULL COMMENT '密码哈希',
    nickname VARCHAR(50) DEFAULT NULL COMMENT '昵称',
    avatar VARCHAR(1000) DEFAULT NULL COMMENT '头像地址',
    phone_number VARCHAR(20) DEFAULT NULL UNIQUE COMMENT '手机号',
    membership_plan VARCHAR(20) NOT NULL DEFAULT 'FREE' COMMENT '会员方案',
    pro_expire_time DATETIME DEFAULT NULL COMMENT 'Pro 到期时间',
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

CREATE TABLE IF NOT EXISTS sekai_memory_book_anime (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '番剧ID',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    title VARCHAR(100) NOT NULL COMMENT '番剧名称',
    type VARCHAR(50) DEFAULT NULL COMMENT '番剧类型',
    status VARCHAR(20) DEFAULT NULL COMMENT '观看状态',
    score DECIMAL(3,1) DEFAULT NULL COMMENT '评分',
    cover_url VARCHAR(1000) DEFAULT NULL COMMENT '番剧封面图片地址',
    watch_date DATE DEFAULT NULL COMMENT '观看日期',
    release_date DATE DEFAULT NULL COMMENT '上映/开播日期',
    total_episodes INT DEFAULT NULL COMMENT '总集数',
    current_episode INT DEFAULT NULL COMMENT '当前集数',
    last_watch_date DATE DEFAULT NULL COMMENT '最近观看日期',
    memory_text TEXT DEFAULT NULL COMMENT '个人回忆、观后感',
    tags VARCHAR(255) DEFAULT NULL COMMENT '标签，用逗号分隔',
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '修改时间',
    INDEX idx_anime_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='番剧回忆表';

CREATE TABLE IF NOT EXISTS sekai_memory_book_character_favorite (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '角色收藏ID',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    anime_id BIGINT DEFAULT NULL COMMENT '番剧ID',
    character_name VARCHAR(100) NOT NULL COMMENT '角色名称',
    image_url VARCHAR(1000) DEFAULT NULL COMMENT '角色图片地址',
    reason VARCHAR(255) DEFAULT NULL COMMENT '喜欢原因',
    favorite_level TINYINT DEFAULT 5 COMMENT '喜爱程度（1-5）',
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_character_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='角色收藏表';

CREATE TABLE IF NOT EXISTS sekai_memory_book_quote (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '台词ID',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    anime_id BIGINT DEFAULT NULL COMMENT '番剧ID',
    character_name VARCHAR(100) DEFAULT NULL COMMENT '说出台词的角色名',
    content VARCHAR(500) NOT NULL COMMENT '台词内容',
    feeling TEXT DEFAULT NULL COMMENT '这句台词带来的感受',
    tag VARCHAR(50) DEFAULT NULL COMMENT '标签',
    video_url VARCHAR(1000) DEFAULT NULL COMMENT '台词视频地址',
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_quote_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='台词收藏表';

CREATE TABLE IF NOT EXISTS sekai_memory_book_order (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '订单ID',
    order_no VARCHAR(64) NOT NULL UNIQUE COMMENT '订单号',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    plan_code VARCHAR(50) NOT NULL COMMENT '方案代码',
    amount DECIMAL(10,2) NOT NULL COMMENT '金额',
    pay_channel VARCHAR(30) NOT NULL DEFAULT 'DEMO' COMMENT '支付渠道',
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' COMMENT '订单状态',
    paid_time DATETIME DEFAULT NULL COMMENT '支付时间',
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_order_user_id (user_id),
    INDEX idx_order_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='会员订单表';

CREATE TABLE IF NOT EXISTS sekai_memory_book_anime_order (
    user_id BIGINT NOT NULL,
    anime_id BIGINT NOT NULL,
    position_index INT NOT NULL,
    PRIMARY KEY (user_id, anime_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='番剧自定义顺序';

CREATE TABLE IF NOT EXISTS sekai_memory_book_login_daily (
    user_id BIGINT NOT NULL,
    login_day DATE NOT NULL,
    login_count INT NOT NULL DEFAULT 0,
    last_login_ms BIGINT DEFAULT NULL,
    last_seen_ms BIGINT NOT NULL,
    PRIMARY KEY (user_id, login_day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='登录活跃统计';
