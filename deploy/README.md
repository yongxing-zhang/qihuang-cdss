# 本地开发基础设施（虚拟机 Docker Compose）

当前开发环境使用虚拟机（`192.168.150.101`）上的 Docker Compose 运行 MySQL 和 Redis；后端、前端、Agent 代码在 Windows 本机用 IDEA / PyCharm 开发和运行，通过虚拟机 IP 连接中间件。

| 服务 | 虚拟机地址 | 说明 |
|---|---|---|
| MySQL 8.0 | `192.168.150.101:3307` | 数据库 `qihuang`，用户 `qihuang`（虚拟机自带 MySQL 占用 3306） |
| Redis 7.2 | `192.168.150.101:6379` | 需要密码 |
| 后端 Java | 本机 IDEA 运行，端口 `8080` | 连接虚拟机上的 MySQL / Redis |
| Agent Python | 本机 PyCharm 运行，端口 `8000` | FastAPI |

## 1. 启动容器

在虚拟机上进入本目录后执行：

```bash
cp .env.example .env
vi .env   # 修改真实密码，不要提交到 Git
docker compose up -d
docker compose ps
```

MySQL 首次初始化需要一些时间，等 `docker compose ps` 中两个服务都显示 `healthy` 即可。

## 2. 后端环境变量

在 IDEA 的 `QiHuangApplication` Run Configuration 中设置：

- `DB_HOST=192.168.150.101`
- `DB_PORT=3307`
- `DB_NAME=qihuang`
- `DB_USERNAME=qihuang`
- `DB_PASSWORD=<MySQL 密码>`
- `REDIS_HOST=192.168.150.101`
- `REDIS_PORT=6379`
- `REDIS_PASSWORD=<Redis 密码>`

密码不要写进 `application.yml` 或提交到 Git。

## 3. 验证

启动后端后访问：

```text
http://localhost:8080/api/v1/actuator/health
```

返回 JSON 中 `db` 和 `redis` 的 `status` 都为 `UP` 即表示 MySQL、Redis 连接正常。

## 4. 后续扩展

M3 / M4 / M5 需要 PostgreSQL、Milvus、RabbitMQ、Elasticsearch 等中间件时，继续在 `docker-compose.yml` 中追加服务即可；当前 M1 阶段只启动 MySQL 和 Redis，避免虚拟机内存和磁盘压力过大。
