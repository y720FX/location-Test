# 炸金花游戏 · 前端

基于 React 18 + TypeScript + Tailwind CSS 的炸金花在线棋牌游戏前端，包含游戏大厅、实时牌桌和管理员后台。

---

## 技术栈

| 技术 | 用途 |
|---|---|
| React 18 + TypeScript | UI 框架 |
| Vite | 构建工具 |
| Tailwind CSS | 样式（经典赌桌风格） |
| Zustand | 全局状态管理 |
| Socket.IO Client | 实时通信 |
| Axios | HTTP 请求 |
| React Router v6 | 页面路由 |

---

## 项目结构

```
client/
├── src/
│   ├── pages/
│   │   ├── Login.tsx              # 登录/注册页
│   │   ├── Hall.tsx               # 游戏大厅
│   │   ├── Room.tsx               # 游戏房间（牌桌）
│   │   └── admin/
│   │       ├── AdminLayout.tsx    # 后台布局（侧边栏）
│   │       ├── Dashboard.tsx      # 运营总览
│   │       ├── Users.tsx          # 账号管理
│   │       ├── RoomConfig.tsx     # 场次配置
│   │       └── Records.tsx        # 战绩查询
│   ├── components/
│   │   ├── Card.tsx               # 扑克牌组件
│   │   ├── BetPanel.tsx           # 下注操作面板
│   │   ├── Timer.tsx              # 倒计时组件
│   │   ├── ResultModal.tsx        # 结算弹窗
│   │   └── ChatBox.tsx            # 聊天框
│   ├── store/
│   │   ├── authStore.ts           # 用户登录状态
│   │   └── gameStore.ts           # 游戏实时状态
│   ├── hooks/
│   │   └── useSocket.ts           # Socket.IO 连接管理
│   ├── utils/
│   │   └── cardUtils.ts           # 扑克牌显示工具函数
│   ├── App.tsx                    # 路由配置
│   ├── main.tsx                   # 入口文件
│   └── index.css                  # 全局样式
├── .env.example                   # 环境变量模板
├── vercel.json                    # Vercel 部署配置
├── vite.config.ts
├── tailwind.config.js
└── package.json
```

---

## 页面路由

| 路径 | 页面 | 权限 |
|---|---|---|
| `/login` | 登录/注册 | 公开 |
| `/hall` | 游戏大厅 | 需登录 |
| `/room/:roomId` | 游戏房间 | 需登录 |
| `/admin` | 管理总览 | 需管理员 |
| `/admin/users` | 账号管理 | 需管理员 |
| `/admin/room-config` | 场次配置 | 需管理员 |
| `/admin/records` | 战绩查询 | 需管理员 |

---

## 第一步：安装依赖

```bash
cd Game-test/client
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
# 后端 API 地址
# 本地开发时留空即可（vite 会自动代理到 localhost:3001）
VITE_API_URL=

# 后端 WebSocket 地址（本地开发填这个）
VITE_SERVER_URL=http://localhost:3001
```

> **部署到 Vercel 时**，将两个变量都改为你的 Railway 后端地址，例如：
> ```
> VITE_API_URL=https://your-app.railway.app
> VITE_SERVER_URL=https://your-app.railway.app
> ```

---

## 第三步：确保后端已启动

前端依赖后端服务，本地开发时需要先启动后端：

```bash
# 先在另一个终端窗口启动后端
cd Game-test/server
npm run dev
```

---

## 第四步：启动前端

```bash
npm run dev
```

启动成功后访问：**http://localhost:5173**

---

## 功能说明

### 普通玩家
- 注册账号或使用管理员分配的账号登录
- 在大厅选择场次（小场/中场/大场）
- 快速加入或手动加入指定房间
- 创建新房间并等待玩家
- 游戏中可以：看牌、跟注、加注、弃牌、全押、比牌
- 查看本局结算结果和手牌展示

### 管理员
- 登录后访问 `/admin` 进入后台
- **账号管理**：创建账号、充值余额、重置密码、禁用账号
- **场次配置**：在线修改底注、带入范围、加注上限，无需重启服务
- **战绩查询**：查看所有历史牌局记录
- **运营总览**：实时监控在线人数和房间状态

---

## 部署到 Vercel

1. 将代码推送到 GitHub
2. 在 [vercel.com](https://vercel.com) 新建项目 → **Import Git Repository**
3. 设置以下参数：
   - **Root Directory**：`Game-test/client`
   - **Framework Preset**：Vite
4. 在 **Environment Variables** 中添加：
   - `VITE_API_URL` = Railway 后端地址（如 `https://your-app.railway.app`）
   - `VITE_SERVER_URL` = 同上
5. 点击 **Deploy**，之后每次 `git push` 自动重新部署

---

## 其他命令

```bash
# 构建生产版本
npm run build

# 预览生产构建效果
npm run preview
```
