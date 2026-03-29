这份技术规范（Spec）旨在指导你利用 **Cloudflare 免费层级** 构建一个实时敏捷估点（Planning Poker）系统。我们将这个项目命名为：**"CloudPoker-Serverless"**。

---

## 1. 项目概述 (Project Overview)
**目标**：构建一个无需服务器维护、零成本运行、支持多人实时同步的敏捷估点工具。
**核心逻辑**：利用 Cloudflare Durable Objects (DO) 作为“房间代理”，协调所有参与者的 WebSocket 连接并管理投票状态。

---

## 2. 技术栈 (Technical Stack)
| 组件 | 技术实现 | 备注 |
| :--- | :--- | :--- |
| **前端托管** | Cloudflare Pages | 部署 React/Vue/Plain JS |
| **后端逻辑** | Cloudflare Workers | 处理 HTTP 请求与 WebSocket 升级 |
| **状态同步** | **Durable Objects (SQLite 模式)** | 核心：存储房间成员、投票值、翻牌状态 |
| **实时通讯** | WebSockets (Hibernation API) | 降低资源消耗，确保免费额度够用 |
| **部署工具** | Wrangler CLI | 官方命令行工具 |

---

## 3. 系统架构 (System Architecture)

1.  **用户流**：用户访问 `poker.pages.dev/room/[roomId]`。
2.  **建立连接**：前端通过 WebSocket 连接到 `poker-api.workers.dev/ws/[roomId]`。
3.  **路由转发**：Worker 根据 `roomId` 将请求路由到特定的 **Durable Object** 实例。
4.  **状态管理**：Durable Object 在内存/SQLite 中维护当前房间的 `State`，并通过 WebSocket 广播变更。

---

## 4. 功能规范 (Functional Requirements)

### 4.1 房间管理
* **创建/加入**：通过 URL 中的 ID 自动创建或加入房间。
* **成员列表**：实时显示当前在线的估点成员。

### 4.2 投票逻辑
* **私密投票**：成员点击点数（如 1, 2, 3, 5, 8），状态更新至 DO，但**不**广播具体数值。
* **状态同步**：广播“某人已投票”的状态，前端显示为“已准备”。

### 4.3 翻牌与重置
* **统一翻牌 (Reveal)**：由任一成员（或管理员）触发，DO 向所有客户端广播每个人的具体点数。
* **统计计算**：前端或后端计算平均分、中位数。
* **重置 (Reset)**：清空所有投票，开始下一轮，卡片变回背面。

---

## 5. 数据协议 (Protocol)

通过 WebSocket 传输 JSON 格式的消息：

| 消息方向 | 类型 (`type`) | 负载 (`payload`) | 说明 |
| :--- | :--- | :--- | :--- |
| **C -> S** | `JOIN` | `{ name: "Xiao" }` | 玩家加入 |
| **C -> S** | `VOTE` | `{ value: 5 }` | 玩家选择点数 |
| **C -> S** | `FLIP` | `null` | 请求翻牌 |
| **S -> C** | `STATE_UPDATE` | `{ players: [...], flipped: false }` | 全局状态广播 |

---

## 6. 开发路线图 (Implementation Milestones)

### 阶段 1：环境初始化
* 安装 Wrangler：`npm install wrangler --save-dev`。
* 配置 `wrangler.toml`，开启 `durable_objects` 并配置 `migrations`（启用 SQLite）。

### 阶段 2：编写 Durable Object (后端核心)
* 实现 `fetch` 方法拦截 WebSocket 升级。
* 利用 `this.ctx.getWebSockets()` 管理连接。
* 使用 `this.ctx.storage` 持久化房间状态。

### 阶段 3：前端界面
* 使用轻量级框架（如 Vite + React）。
* 实现 WebSocket 自动重连机制（应对 Serverless 实例可能的重启）。

### 阶段 4：部署
* 执行 `npx wrangler deploy` 发布后端。
* 在 Cloudflare 控制台连接 GitHub 仓库，自动部署 Pages 前端。

---

## 7. 免费额度优化策略 (Cost Optimization)
* **WebSocket Hibernation**：在代码中调用 `this.ctx.acceptWebSocket(ws)`，让 Worker 在无消息时进入休眠，不计入运行时间。
* **无数据库设计**：由于估点是临时性的，直接利用 DO 的 `storage.put()` 即可，无需额外部署 D1 数据库。

---

