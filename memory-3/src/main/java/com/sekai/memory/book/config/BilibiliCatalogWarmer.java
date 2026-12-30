package com.sekai.memory.book.config;

import com.sekai.memory.book.service.BilibiliCatalog;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * 启动后在后台维护 B站番剧索引。
 *
 * <p>拉取全量索引要翻 80 多页、约 40 秒，绝不能占用启动流程（这台服务器内存本就紧张）。
 * 因此放到单线程后台跑：启动 30 秒后先刷新一次，此后每 12 小时检查一次。
 * 失败只记日志，不影响服务可用性——旧索引会继续生效。
 */
@Component
public class BilibiliCatalogWarmer {

    private static final Logger log = LoggerFactory.getLogger(BilibiliCatalogWarmer.class);
    private final BilibiliCatalog catalog;
    private final ScheduledExecutorService scheduler =
            Executors.newSingleThreadScheduledExecutor(runnable -> {
                Thread thread = new Thread(runnable, "bilibili-catalog");
                thread.setDaemon(true);
                thread.setPriority(Thread.MIN_PRIORITY);
                return thread;
            });

    public BilibiliCatalogWarmer(BilibiliCatalog catalog) {
        this.catalog = catalog;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void schedule() {
        scheduler.schedule(this::warm, 30, TimeUnit.SECONDS);
        scheduler.scheduleWithFixedDelay(this::warm, 12, 12, TimeUnit.HOURS);
    }

    private void warm() {
        try {
            if (catalog.isReady()) {
                log.info("B站番剧索引现有 {} 部，检查是否需要刷新", catalog.size());
                catalog.refreshIfStale();
            } else {
                catalog.refresh();
            }
            log.info("B站番剧索引可用数量：{}", catalog.size());
        } catch (RuntimeException ex) {
            log.warn("B站番剧索引后台刷新失败: {}", ex.getMessage());
        }
    }
}
