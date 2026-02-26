# Guardian Backend

实时位置跟踪系统后端服务。Fastify + PostgreSQL + Redis + WebSocket + Firebase FCM。

## 技术栈

| 层次 | 技术 |
|------|------|
| 运行时 | Node.js 20 LTS |
| 框架 | Fastify 4.x |
| 数据库 | PostgreSQL 16 + Prisma 5.x |
| 缓存 | Redis 7 |
| 实时通信 | WebSocket (`@fastify/websocket`) |
| 消息推送 | Firebase Admin SDK (FCM) |
| 地理编码 | 高德地图 Web API |
| 认证 | JWT RS256 (`@fastify/jwt`) |

## 项目结构

```
guardian-backend/
├── src/
│   ├── index.ts              # 生产启动入口
│   ├── app.ts                # Fastify 工厂函数（可注入依赖，便于测试）
│   ├── hooks/
│   │   └── authenticate.ts   # JWT 权限校验中间件
│   ├── routes/
│   │   ├── auth.ts           # 注册 / Token 刷新 / 获取配置
│   │   ├── location.ts       # 上报 / SOS / 历史 / 拉取
│   │   ├── device.ts         # 配置更新 / 设备绑定 / SOS 确认
│   │   └── ws.ts             # WebSocket 实时推送
│   ├── services/
│   │   ├── fcm.ts            # Firebase FCM 推送
│   │   ├── geocode.ts        # 高德地图逆地理编码
│   │   └── wsManager.ts      # WebSocket 订阅管理
│   └── types/
│       └── fastify.d.ts      # Fastify 类型扩展
├── prisma/
│   └── schema.prisma         # 数据库 Schema
├── tests/
│   ├── helpers/
│   │   ├── buildApp.ts       # 测试用 App 构建器 + Mock
│   │   └── setup.ts          # Vitest 全局配置
│   ├── auth.test.ts          # 认证接口测试（9 个用例）
│   ├── location.test.ts      # 位置接口测试（18 个用例）
│   └── device.test.ts        # 设备配置测试（15 个用例）
├── Dockerfile
├── docker-compose.yml
└── railway.json
```

## API 接口

所有接口统一前缀 `/api/v1`，响应格式：
```json
{ "code": 0, "data": { ... }, "message": "ok" }
```

### 认证接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/v1/auth/register` | 设备注册，返回 JWT + refresh_token |
| POST | `/api/v1/auth/token/refresh` | 刷新 Token |
| GET  | `/api/v1/device/config` | 获取当前设备配置（需 JWT） |

### 位置接口

| 方法 | 路径 | 角色 | 说明 |
|------|------|------|------|
| POST | `/api/v1/location/report` | client | 上报位置，响应携带最新配置 |
| POST | `/api/v1/location/sos` | client | SOS 紧急上报（60s 内限 3 次） |
| GET  | `/api/v1/location/latest` | manager | 获取设备最新位置 |
| GET  | `/api/v1/location/history` | manager | 获取历史轨迹 |
| POST | `/api/v1/location/pull` | manager | 主动拉取位置 |

### 设备管理

| 方法 | 路径 | 角色 | 说明 |
|------|------|------|------|
| PATCH | `/api/v1/device/config` | manager | 更新设备配置，FCM 通知客户端 |
| POST  | `/api/v1/device/bind` | manager | 绑定客户端设备 |
| POST  | `/api/v1/sos/acknowledge` | manager | 确认 SOS 已处理 |

### WebSocket

```
ws://your-domain/ws/location?token=<JWT>&device_id=<CLIENT_DEVICE_ID>
```

- 仅 `role=manager` 可连接
- 连接后立即推送最新位置快照
- 客户端每 30s 发 `{"type":"ping"}`，服务器回 `{"type":"pong"}`
- 消息类型：`location_update` / `location_snapshot` / `sos` / `pull_result` / `pull_timeout`

## 本地开发

```bash
# 1. 复制环境变量
cp .env.example .env
# 编辑 .env，填入真实值

# 2. 启动所有依赖服务
docker-compose up -d postgres redis

# 3. 安装依赖
npm install

# 4. 初始化数据库
npx prisma migrate dev --name init

# 5. 启动开发服务器
npm run dev
```

## 运行测试

```bash
npm test
# 或监听模式
npm run test:watch
```

**测试覆盖：42 个用例，3 个测试文件**  
测试使用内存 Mock（无需真实数据库 / Redis），可离线运行。

## 生成 JWT RS256 密钥

```bash
# 生成私钥
openssl genrsa -out private.pem 2048
# 提取公钥
openssl rsa -in private.pem -pubout -out public.pem

# 转为 Base64（存入环境变量）
cat private.pem | base64 | tr -d '\n'   # → JWT_PRIVATE_KEY
cat public.pem  | base64 | tr -d '\n'   # → JWT_PUBLIC_KEY
```

## Railway 部署步骤

### 1. 推送代码到 GitHub

```bash
cd guardian-backend
git init
git add .
git commit -m "feat: initial backend implementation"
git remote add origin https://github.com/your-username/guardian-backend.git
git push -u origin main
```

### 2. 在 Railway 创建服务

1. 登录 [railway.app](https://railway.app) → New Project
2. 选择 **Deploy from GitHub repo** → 选择你的仓库
3. Railway 会自动检测 `railway.json` 并使用 Nixpacks 构建

### 3. 添加 PostgreSQL 插件

Railway Dashboard → 项目 → **Add Service** → **Database** → **PostgreSQL**  
Railway 会自动设置 `DATABASE_URL` 环境变量。

### 4. 添加 Redis 插件

Add Service → **Database** → **Redis**  
Railway 会自动设置 `REDIS_URL` 环境变量。

### 5. 设置环境变量

在 Railway 项目的 **Variables** 页面添加以下变量：

```
JWT_PRIVATE_KEY=<base64-private-key>
JWT_PUBLIC_KEY=<base64-public-key>
FCM_SERVICE_ACCOUNT=<base64-firebase-service-account-json>
AMAP_API_KEY=<your-amap-key>
```

> `DATABASE_URL` 和 `REDIS_URL` 由 Railway 自动注入，不需要手动添加。

### 6. 部署

推送任何代码到 `main` 分支即自动触发重新部署。  
Railway 执行流程：
1. `npm run build`（= `prisma generate && tsc`）
2. `npx prisma migrate deploy`（自动迁移数据库）
3. `node dist/index.js`

### 验证部署

```bash
curl https://your-app.railway.app/health
# 返回：{"status":"ok","timestamp":"..."}
```

## Docker Compose（本地完整运行）

```bash
# 首先准备 .env 文件（含 JWT_PRIVATE_KEY / JWT_PUBLIC_KEY）
docker-compose up --build
```

服务地址：`http://localhost:3000`

## 环境变量说明

| 变量名 | 必填 | 说明 |
|--------|------|------|
| `DATABASE_URL` | ✅ | PostgreSQL 连接串 |
| `REDIS_URL` | ✅ | Redis 连接串 |
| `JWT_PRIVATE_KEY` | ✅ | RS256 私钥（Base64） |
| `JWT_PUBLIC_KEY` | ✅ | RS256 公钥（Base64） |
| `FCM_SERVICE_ACCOUNT` | 推荐 | Firebase 服务账号 JSON（Base64），无此项 FCM 推送不生效 |
| `AMAP_API_KEY` | 推荐 | 高德 API Key，无此项地址逆解析不生效 |
| `PORT` | 否 | 监听端口，默认 3000（Railway 自动注入） |
| `LOG_LEVEL` | 否 | 日志级别，默认 `info` |
