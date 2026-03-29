# CloudPoker

> 免费、无服务器、实时多人敏捷估点工具，部署于 Cloudflare 免费层级。
>
> A free, serverless, real-time Planning Poker app powered entirely by the Cloudflare free tier.

---

## 灵感来源 / Inspiration

本项目的设计与交互灵感来源于 [poker4fun](https://just4fun.github.io/projects/poker4fun/)，在此基础上使用现代技术栈重新实现，并部署在 Cloudflare 的全球边缘网络上，实现真正的零成本运行。

## 功能特性 / Features

- **即开即用**：通过房间 ID 直接创建或加入房间，无需注册账号
- **实时同步**：基于 WebSocket，所有参与者的投票状态实时更新
- **私密投票**：翻牌前其他人只能看到"已投票"状态，看不到具体点数
- **一键翻牌**：任意成员均可触发翻牌，同时展示所有人的选择
- **结果统计**：翻牌后自动计算平均分、中位数及点数分布
- **一键重置**：清空本轮投票，立即开始下一轮
- **邀请便捷**：点击房间 URL 即可复制，分享给团队成员
- **轮次计数**：实时显示当前房间已进行的估点轮次
- **全局统计**：首页展示所有房间的历史翻牌总次数

## 点数卡片 / Card Values

```
0   0.5   1   2   3   5   8   13   21   ?   ☕
```

## 技术栈 / Tech Stack

| 层级     | 技术                                           |
| :------- | :--------------------------------------------- |
| 前端     | React 18 + TypeScript + Vite + Tailwind CSS v4 |
| 前端托管 | Cloudflare Pages                               |
| 后端逻辑 | Cloudflare Workers (TypeScript)                |
| 实时状态 | Cloudflare Durable Objects (SQLite 模式)       |
| 实时通讯 | WebSocket Hibernation API                      |

## 架构说明 / Architecture

```
Browser  ──(HTTPS)──►  Cloudflare Pages  (静态前端)
   │
   └──(WebSocket)──►  Cloudflare Worker  ──►  Durable Object (PokerRoom)
                        路由 /ws/:roomId          │
                                            维护房间状态
                                            广播 STATE_UPDATE
```

- 每个房间对应一个独立的 **Durable Object** 实例，在内存+SQLite 中维护成员列表与投票状态
- 采用 **WebSocket Hibernation API**，Worker 在无消息时自动休眠，不消耗运行时配额
- 前端通过 `localStorage` 持久化玩家 ID 和昵称，刷新页面后自动重新接入

## 消息协议 / WebSocket Protocol

| 方向            | 类型           | 说明                                           |
| :-------------- | :------------- | :--------------------------------------------- |
| Client → Server | `JOIN`         | 加入房间                                       |
| Client → Server | `VOTE`         | 提交点数 `{ value: 5 }`                        |
| Client → Server | `FLIP`         | 请求翻牌                                       |
| Client → Server | `RESET`        | 重置本轮                                       |
| Server → Client | `STATE_UPDATE` | 广播全局状态 `{ players, flipped, flipCount }` |

## 目录结构 / Project Structure

```
poker-ng/
├── frontend/          # React 前端 (Cloudflare Pages)
│   ├── src/
│   │   ├── pages/     # Home.tsx, Room.tsx
│   │   ├── components/# CardDeck, PlayerList, PokerCard, ResultPanel
│   │   ├── hooks/     # usePokerRoom (WebSocket 逻辑)
│   │   └── types.ts
│   └── vite.config.ts
└── worker/            # Cloudflare Worker + Durable Object
    ├── src/
    │   ├── index.ts   # Worker 入口，路由 /ws/:roomId 和 /api/stats
    │   ├── PokerRoom.ts  # Durable Object 核心逻辑
    │   └── types.ts
    └── wrangler.toml
```

## 本地开发 / Local Development

### 前提条件

- Node.js >= 18
- Cloudflare 账号（用于部署）

### 启动后端 Worker

```bash
cd worker
npm install
npm run dev        # 启动本地 Wrangler 开发服务器
```

### 启动前端

```bash
cd frontend
npm install
# 创建 .env.local，指向本地 Worker 地址
echo "VITE_API_URL=http://localhost:8787" > .env.local
npm run dev
```

浏览器访问 `http://localhost:5173` 即可开始使用。

## 部署 / Deployment

### 1. 部署后端 Worker

```bash
cd worker
npx wrangler deploy
```

部署成功后记录 Worker 的 URL，例如 `https://poker-worker.<your-subdomain>.workers.dev`。

### 2. 部署前端到 Cloudflare Pages

在 Cloudflare 控制台连接 GitHub 仓库，配置如下：

| 配置项                  | 值                                                  |
| :---------------------- | :-------------------------------------------------- |
| 构建命令                | `npm run build`                                     |
| 构建输出目录            | `dist`                                              |
| 根目录                  | `frontend`                                          |
| 环境变量 `VITE_API_URL` | `https://poker-worker.<your-subdomain>.workers.dev` |
| 环境变量 `VITE_WS_URL`  | `wss://poker-worker.<your-subdomain>.workers.dev`   |

或使用 Wrangler CLI：

```bash
cd frontend
npm run build
npx wrangler pages deploy dist --project-name poker-frontend
```

## 免费额度说明 / Why It's Free

| Cloudflare 产品      | 免费额度        | 本项目用量                           |
| :------------------- | :-------------- | :----------------------------------- |
| Workers              | 10 万次请求/天  | 每次 WebSocket 连接仅 1 次 HTTP 请求 |
| Durable Objects      | 100 万次请求/月 | 每条消息 1 次调用                    |
| Durable Objects 存储 | 1 GB            | 房间数据极小（KB 级）                |
| Pages                | 无限静态请求    | 前端完全免费                         |

得益于 **WebSocket Hibernation**，Durable Object 在连接空闲时不计入运行时间，极大降低了资源消耗。

---

> 设计灵感：[poker4fun](https://just4fun.github.io/projects/poker4fun/)
