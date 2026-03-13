# 炸金花游戏 · 后端服务

基于 Node.js + Express + Socket.IO 的炸金花在线棋牌游戏后端，支持实时多人对战、三种场次配置、用户管理和战绩记录。

---

## 技术栈

| 技术 | 用途 |
|---|---|
| Node.js + TypeScript | 运行环境 |
| Express | HTTP API 路由 |
| Socket.IO | 实时游戏通信 |
| MongoDB + Mongoose | 数据持久化 |
| JWT + bcryptjs | 用户认证加密 |

---

## 项目结构

```
server/
├── src/
│   ├── config/
│   │   ├── database.ts        # MongoDB 连接
│   │   └── gameConfig.ts      # 场次默认配置常量
│   ├── models/
│   │   ├── User.ts            # 用户数据模型
│   │   ├── GameRecord.ts      # 战绩数据模型
│   │   └── RoomConfig.ts      # 场次配置数据模型
│   ├── middleware/
│   │   └── auth.ts            # JWT 鉴权中间件
│   ├── routes/
│   │   ├── auth.ts            # 登录/注册接口
│   │   ├── user.ts            # 用户信息接口
│   │   ├── room.ts            # 房间列表接口
│   │   └── admin.ts           # 管理员接口
│   ├── socket/
│   │   └── gameHandler.ts     # Socket.IO 游戏事件
│   ├── game/
│   │   ├── CardEngine.ts      # 洗牌/发牌引擎
│   │   ├── HandRanker.ts      # 牌型判断与比较
│   │   └── GameRoom.ts        # 游戏房间状态机
│   └── index.ts               # 服务入口
├── .env.example               # 环境变量模板
├── railway.json               # Railway 部署配置
├── package.json
└── tsconfig.json
```

---

## 第一步：安装依赖

```bash
cd Game-test/server
npm install
```

---

## 第二步：配置环境变量

复制模板文件并编辑：

```bash
cp .env.example .env
```

打开 `.env`，填入以下内容：

```env
# MongoDB 连接地址
# 方式一：使用 MongoDB Atlas 免费云数据库（推荐）
#   1. 前往 https://www.mongodb.com/atlas 注册
#   2. 创建免费集群，获取连接地址
MONGODB_URI=mongodb+srv://用户名:密码@cluster0.xxxxx.mongodb.net/zhajinhua

# JWT 加密密钥（自己生成，不要泄露）
# 生成命令：node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=填入你生成的随机字符串

# 服务端口（默认 3001，一般不用改）
PORT=3001

# 允许跨域的前端地址（本地开发填这个）
CLIENT_URL=http://localhost:5173
```

---

## 第三步：本地启动（开发模式）

```bash
npm run dev
```

启动成功后会看到：

```
✅ MongoDB 连接成功
✅ 默认场次配置已初始化
🚀 服务已启动，端口: 3001
```

---

## 第四步：初始化管理员账号

服务启动后，先通过 API 注册一个普通账号，然后在 MongoDB 数据库中将该用户的 `role` 字段改为 `"admin"`：

**使用 MongoDB Atlas 网页控制台：**
1. 进入 Atlas → Collections → `users` 表
2. 找到你的账号，点击编辑
3. 将 `role` 字段值从 `"player"` 改为 `"admin"`
4. 保存，重新登录即可访问 `/admin` 后台

---

## API 接口一览

### 认证（无需登录）

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/auth/register` | 注册账号 |
| POST | `/api/auth/login` | 登录 |
| GET | `/api/health` | 服务健康检查 |

### 用户（需登录）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/user/me` | 获取当前用户信息 |
| PUT | `/api/user/profile` | 修改头像 |
| GET | `/api/user/records` | 我的战绩 |

### 房间（需登录）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/rooms?type=1` | 获取房间列表 |
| POST | `/api/rooms` | 创建房间 |

### 管理员（需管理员权限）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/users` | 用户列表 |
| POST | `/api/admin/users` | 创建账号 |
| PUT | `/api/admin/users/:id` | 编辑账号/充值/禁用 |
| GET | `/api/admin/room-configs` | 场次配置列表 |
| PUT | `/api/admin/room-configs/:type` | 编辑场次配置 |
| GET | `/api/admin/records` | 所有战绩 |
| GET | `/api/admin/online` | 实时在线监控 |

---

## Socket.IO 事件

### 客户端发送

| 事件 | 参数 | 说明 |
|---|---|---|
| `join_room` | `{ roomId, buyIn }` | 加入房间 |
| `quick_join` | `{ type, buyIn }` | 快速匹配 |
| `ready` | 无 | 准备就绪 |
| `look_card` | 无 | 看牌 |
| `call` | 无 | 跟注 |
| `raise` | `{ amount }` | 加注 |
| `fold` | 无 | 弃牌 |
| `allin` | 无 | 全押 |
| `compare` | `{ targetId }` | 比牌 |
| `send_chat` | `{ message }` | 发送聊天 |
| `leave_room` | 无 | 离开房间 |

### 服务端推送

| 事件 | 说明 |
|---|---|
| `room_state` | 房间状态全量更新 |
| `deal_cards` | 私发手牌（仅本人） |
| `your_turn` | 轮到你操作 |
| `player_action` | 某玩家操作广播 |
| `game_start` | 游戏开始 |
| `game_result` | 本局结算结果 |
| `chat_message` | 聊天消息广播 |
| `error` | 错误提示 |

---

## 部署到 Railway

1. 将代码推送到 GitHub
2. 在 [railway.app](https://railway.app) 新建项目 → **Deploy from GitHub repo**
3. 设置根目录为 `Game-test/server`
4. 在 Railway 项目中添加 **MongoDB** 插件（`MONGODB_URI` 会自动注入）
5. 在 **Variables** 面板手动添加：
   - `JWT_SECRET` = 你的随机密钥
   - `CLIENT_URL` = 你的 Vercel 前端地址（部署前端后再填）
6. 之后每次 `git push` 到主分支，Railway 自动重新部署

---

## 其他命令

```bash
# 编译 TypeScript（生产构建）
npm run build

# 启动编译后的生产版本
npm start
```
