package com.example.demo.chat.config;

import io.lettuce.core.ClientOptions;
import io.lettuce.core.RedisURI;
import io.lettuce.core.SocketOptions;
import io.lettuce.core.TimeoutOptions;
import io.lettuce.core.resource.ClientResources;
import io.lettuce.core.resource.DefaultClientResources;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.connection.RedisPassword;
import org.springframework.data.redis.connection.RedisStandaloneConfiguration;
import org.springframework.data.redis.connection.lettuce.LettuceClientConfiguration;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.util.StringUtils;

import java.time.Duration;

@Configuration
/**
Redis缓存配置类。
 * 配置Redis连接工厂、序列化器和缓存管理器。
 */
public class RedisConfig {

    private static final Logger logger = LoggerFactory.getLogger(RedisConfig.class);

    @Value("${spring.data.redis.host:localhost}")
    private String redisHost;

    @Value("${spring.data.redis.port:6379}")
    private int redisPort;

    @Value("${spring.data.redis.timeout:6000ms}")
    private Duration redisTimeout;

    /** 建立连接的超时。Redis 不可用时必须快速失败，否则每次对话都要等它重试完。 */
    @Value("${spring.data.redis.connect-timeout:2s}")
    private Duration redisConnectTimeout;

    /** 华为云 DCS for Redis 默认要求密码认证（AUTH），本地无密码时留空即可。 */
    @Value("${spring.data.redis.password:}")
    private String redisPassword;

    /** 逻辑库编号，DCS 默认 0。 */
    @Value("${spring.data.redis.database:0}")
    private int redisDatabase;

    /** DCS 若开启 TLS，需要把该值设为 true。 */
    @Value("${spring.data.redis.ssl.enabled:false}")
    private boolean redisSslEnabled;

    @Bean(destroyMethod = "shutdown")
    public ClientResources clientResources() {
        return DefaultClientResources.create();
    }

    @Bean
    @Primary
    public RedisConnectionFactory redisConnectionFactory(ClientResources clientResources) {
        boolean hasPassword = StringUtils.hasText(redisPassword);
        logger.info("Creating Redis connection factory: {}:{} db={} auth={} ssl={}",
                redisHost, redisPort, redisDatabase, hasPassword ? "yes" : "no", redisSslEnabled);

        RedisStandaloneConfiguration config = new RedisStandaloneConfiguration(redisHost, redisPort);
        config.setDatabase(redisDatabase);
        if (hasPassword) {
            // 华为云 DCS 的实例密码，从环境变量 DCS_PASSWORD 注入，不落盘
            config.setPassword(RedisPassword.of(redisPassword));
        }

        ClientOptions clientOptions = ClientOptions.builder()
                .socketOptions(SocketOptions.builder()
                        .connectTimeout(redisConnectTimeout)
                        .build())
                .timeoutOptions(TimeoutOptions.builder()
                        .fixedTimeout(redisTimeout)
                        .build())
                // Redis 只是缓存，断线时必须快速失败让上层回落到内存缓存；
                // 开启自动重连会在不可用时反复重试，单次对话会因此卡住几十秒。
                .autoReconnect(false)
                .build();

        LettuceClientConfiguration.LettuceClientConfigurationBuilder clientConfigBuilder =
                LettuceClientConfiguration.builder()
                        .clientResources(clientResources)
                        .clientOptions(clientOptions)
                        .commandTimeout(redisTimeout)
                        .shutdownTimeout(Duration.ofSeconds(2));

        if (redisSslEnabled) {
            clientConfigBuilder.useSsl();
        }

        LettuceConnectionFactory factory =
                new LettuceConnectionFactory(config, clientConfigBuilder.build());
        factory.afterPropertiesSet();

        logger.info("Redis connection factory created successfully");
        return factory;
    }

    @Bean
    @Primary
    public StringRedisTemplate stringRedisTemplate(RedisConnectionFactory connectionFactory) {
        StringRedisTemplate template = new StringRedisTemplate();
        template.setConnectionFactory(connectionFactory);
        template.afterPropertiesSet();
        return template;
    }
}