# 网关补丁：让「远行向导」对未登录访客可用

## 为什么要打这个补丁

`memory-14` 的 `/api/travel` 是一个网关（`TravelGatewayController`），它把请求转给独立的
`ykd-7` 后端（`127.0.0.1:8096/api/sekai/*`）。原实现里：

```java
Object user = session.getAttribute("user");
if (user == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "请先登录");
```

也就是**未登录访客一律 401**，而「综合伙伴」「绿意管家」是匿名的，三个助手体验不一致。

补丁改成：

```java
Object user = session.getAttribute("user");
String identity = user != null ? "sekai:" + user : "anon:" + session.getId();
...
body.put("userId", identity);
```

登录用户仍用账号身份（记忆按账号隔离），未登录访客用会话级匿名 ID（同一浏览器保持同一份记忆）。

## 文件

| 文件 | 用途 |
|---|---|
| `TravelGatewayController.java` | 打好补丁的完整源文件，覆盖 `memory-14` 的同名文件 |
| `sekai-travel.service` | ykd-7 的 systemd 单元（127.0.0.1:8096，-Xmx288m） |

## 编译与替换（重要：两个坑）

服务器只有 JRE，没有 `javac`/`jar`。做法是临时下载一个 JDK 到 `/opt/jdk-temp`，编译完删除。

```bash
# 0) 备份
cp /opt/sekai-anime/app.jar /var/backups/sekai-services/app.jar.bak-$(date +%Y%m%d-%H%M%S)

# 1) 临时 JDK（用完删）
cd /tmp
curl -sSL -o jdk.tar.gz https://repo.huaweicloud.com/openjdk/21.0.2/openjdk-21.0.2_linux-x64_bin.tar.gz
mkdir -p /opt/jdk-temp && tar xzf jdk.tar.gz -C /opt/jdk-temp
JH=/opt/jdk-temp/jdk-21.0.2

# 2) 解包依赖
cd /tmp/ykpatch && mkdir -p out stage/BOOT-INF/classes/com/example/demo/ai
"$JH/bin/jar" xf /opt/sekai-anime/app.jar BOOT-INF/classes BOOT-INF/lib

# 3) 编译：必须带 -parameters
"$JH/bin/javac" -encoding UTF-8 -nowarn -parameters \
  -cp "BOOT-INF/lib/*:BOOT-INF/classes" -d out TravelGatewayController.java

# 4) 写入必须落在 BOOT-INF/classes 下
cp out/com/example/demo/ai/TravelGatewayController.class stage/BOOT-INF/classes/com/example/demo/ai/
"$JH/bin/jar" uf /opt/sekai-anime/app.jar -C stage BOOT-INF/classes/com/example/demo/ai/TravelGatewayController.class

# 5) 重启并验证
systemctl restart sekai-anime
curl -s "http://127.0.0.1:8094/api/travel/reminders/pending?assistant=travel&conversationId=probe"
```

### 坑一：漏 `-parameters` → 提醒接口 500

Spring 靠参数名解析 `@RequestParam`，没这个编译参数会在运行时报：

```
IllegalArgumentException: Name for argument of type [String] not specified,
and parameter name information not available via reflection.
```

表现为聊天正常、只有 `/api/travel/reminders/pending` 返回 500。

### 坑二：`jar uf` 写到 jar 根目录 → 启动即崩

如果写成 `cd out && jar uf app.jar com/example/demo/...class`，类会被放到 jar 根。
Spring Boot 会把根目录当作**系统 classpath**，用 `AppClassLoader` 加载，因而拿不到
`BOOT-INF/lib` 里的依赖，启动报：

```
NoClassDefFoundError: org/springframework/http/HttpStatusCode
```

必须带 `BOOT-INF/classes/` 前缀写入。验证方式：

```bash
"$JH/bin/jar" tf /opt/sekai-anime/app.jar | grep TravelGatewayController
# 期望只有：BOOT-INF/classes/com/example/demo/ai/TravelGatewayController.class
```

## 回滚

```bash
systemctl stop sekai-anime
cp /var/backups/sekai-services/app.jar.bak-<ts> /opt/sekai-anime/app.jar
systemctl start sekai-anime
```

回滚后旅行助手回到「必须登录」，另外两个助手不受影响。
