package com.example.demo.utils;

import lombok.extern.slf4j.Slf4j;

import java.net.http.HttpClient;
import java.time.Duration;

/**
 * 安全的 java.net.http.HttpClient 工厂。
 *
 * 背景：Windows 下 HttpClient 构造时需要在 127.0.0.1 上建立 NIO 回环管道（PipeImpl）。
 * 当防火墙/杀毒软件/VPN 劫持或 Winsock 目录损坏时，会抛出
 * "IOException: Unable to establish loopback connection"，
 * 导致持有 HttpClient 的 Bean 初始化失败、整个 Spring 应用无法启动。
 *
 * 策略：
 * 1. 先用默认配置创建；
 * 2. 失败则尝试切换 IPv4 栈（-Djava.net.preferIPv4Stack=true）后重建；
 * 3. 仍失败则返回 null，由调用方降级（相关联网功能不可用，但应用可正常启动）。
 *
 * 注意：返回值可能为 null，调用方必须做判空防护（调用处一般已有 try-catch 降级逻辑）。
 */
@Slf4j
public final class SafeHttpClientFactory {

    private SafeHttpClientFactory() {
    }

    public static HttpClient create() {
        return create(Duration.ofSeconds(10));
    }

    public static HttpClient create(Duration connectTimeout) {
        return create(connectTimeout, null);
    }

    /**
     * 可指定 HTTP 协议版本的创建入口。
     *
     * <p>2026-11-15 实测：Java HttpClient 默认的 HTTP/2 到 graphql.anilist.co 在本机网络
     * 环境下会随机 {@code HttpConnectTimeoutException}（3 次里 2 次卡满 10 秒），
     * 强制 {@code HTTP_1_1} 后 3 次都在 1 秒左右返回 200。curl 不受影响，所以只看 curl
     * 会误判成「服务偶发抖动」。番剧数据源请固定用 HTTP_1_1。
     *
     * @param version 为 null 时保持 JDK 默认（HTTP/2）
     */
    public static HttpClient create(Duration connectTimeout, HttpClient.Version version) {
        try {
            return build(connectTimeout, version);
        } catch (Throwable first) {
            log.warn("HttpClient 创建失败（默认配置）：{}", first.toString());
            try {
                System.setProperty("java.net.preferIPv4Stack", "true");
                HttpClient client = build(connectTimeout, version);
                log.info("HttpClient 切换 IPv4 栈后创建成功");
                return client;
            } catch (Throwable second) {
                log.error("HttpClient 创建彻底失败，相关联网功能将降级不可用（应用继续启动）。"
                        + "请检查防火墙/杀毒软件/VPN，或以管理员身份执行 netsh winsock reset 后重启电脑。原因：{}",
                        second.toString());
                return null;
            }
        }
    }

    private static HttpClient build(Duration connectTimeout, HttpClient.Version version) {
        HttpClient.Builder builder = HttpClient.newBuilder();
        if (connectTimeout != null) {
            builder.connectTimeout(connectTimeout);
        }
        if (version != null) {
            builder.version(version);
        }
        return builder.build();
    }
}
