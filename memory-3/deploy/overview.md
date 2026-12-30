# 登录数据概览

- 本地：`http://localhost:8083/admin/overview`
- 服务器：`https://sekaisong.com/SekaiMemory/admin/overview`
- 用站长账号 `sekai`（用户 ID 3）登录后，首页导航显示「数据概览」。普通用户不能查看。
- 站长 ID 使用 `sekai.website.admin-user-id` / `SEKAI_ADMIN_USER_ID` 配置，默认值为 3。
- `/admin/**` 由 Spring Security 的 `ROLE_ADMIN` 保护，普通用户访问返回 403。

## 配置与迁移

服务器外部配置 `application-prod.properties` 至少需要：

```properties
spring.datasource.url=${SEKAI_DB_URL}
spring.datasource.username=${SEKAI_DB_USERNAME}
spring.datasource.password=${SEKAI_DB_PASSWORD}
sekai.website.admin-user-id=${SEKAI_ADMIN_USER_ID:3}
```

首次启动会用 Flyway 执行 `classpath:db/migration`；已有数据库通过
`spring.flyway.baseline-on-migrate=true` 建立 version 0 基线后继续迁移。
`sekai_memory_book_anime_order` 与 `sekai_memory_book_login_daily` 由 V1 迁移创建，
不再依赖 `@PostConstruct` 建表。

统计包含注册人数、累计及今日登录人数、今日登录次数、近 7 天登录人数和趋势，以及最近 20 个登录账号。自然日按北京时间计算，人数按账号去重。历史未记录的登录不会补造。本地与服务器分别读取自己的数据库。

`sekai_memory_book_login_daily` 在启动时自动创建。只有认证成功才增加登录次数；已登录用户访问页面时每分钟最多更新一次活跃时间。「近 5 分钟活跃」是估算，静置页面不发送心跳，退出后的活跃记录最多保留 5 分钟。

管理页使用 `private, no-store`，并绕过 Service Worker 离线缓存；不展示密码、手机号或 IP。

本地需要 Java 21 或以上。当前机器的默认临时目录会导致 Java 回环连接错误，可为该进程指定项目内的临时目录：

```powershell
New-Item -ItemType Directory -Path target/jvm-tmp -Force | Out-Null
& 'F:\Sekai_Development_Tools\JDK-2\bin\java.exe' -Xmx256m '-Djdk.net.unixdomain.tmpdir=F:/Sekai_Project/Sekai_two/memory-3/target/jvm-tmp' -jar target/ebusiness-0.0.1-SNAPSHOT.jar
```

本次服务器更新仅替换应用 JAR，保留现有 Nginx、数据库配置和服务内存限制。更新前的 JAR 备份保存在 `/opt/sekai-memory/backups/app-before-overview-*.jar`。
