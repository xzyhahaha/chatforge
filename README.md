# ChatForge

ChatForge 是一个类 ChatGPT 产品形态的 AI 对话与图片生成网站。项目使用 Next.js 全栈方案，OpenAI API Key 只在服务端环境变量读取，前端不会暴露 Key。

项目定位是一个可私有化部署的轻量 AI 工作台，适合个人、团队或内部业务场景快速搭建自己的对话与图片生成入口。它内置账号体系、会话管理、图片历史、分享链接、数据库限流和 Docker/Node 部署文档，重点兼顾易部署、可扩展和服务端密钥安全。

非 Docker 部署请看：[DEPLOY_NODE.md](./DEPLOY_NODE.md)

Docker 部署请看：[DEPLOY.md](./DEPLOY.md)

非 Docker 一键部署脚本：[deploy-node.sh](./deploy-node.sh)

上传 `chatforge-source.zip` 和 `deploy-node.sh` 后可在 Linux 上执行：

```bash
chmod +x deploy-node.sh
./deploy-node.sh
```

## 功能

- 邮箱密码注册、登录、退出，密码使用 bcrypt hash 保存
- JWT HttpOnly Cookie 登录态
- 未登录也可访问 `/chat`、`/images`，登录后保存会话与图片历史
- 管理员可在 `/settings` 生成无需登录、无限使用的分享链接
- 登录用户支持会话列表、会话标题修改、删除会话、历史消息查看
- OpenAI Responses API 流式对话输出
- Markdown 渲染和代码块高亮
- OpenAI Images API 图片生成，支持 `1024x1024`、`1024x1536`、`1536x1024`
- 图片生成历史保存
- PostgreSQL + Prisma ORM
- 数据库限流：默认每用户每分钟 10 次、每天 200 次 AI 请求
- Docker 部署，连接外部 PostgreSQL

## 技术栈

- Next.js + TypeScript
- Tailwind CSS
- Prisma ORM
- PostgreSQL
- OpenAI Node SDK
- JWT + bcryptjs

## 本地开发

1. 安装依赖：

```bash
npm install
```

2. 准备环境变量：

```bash
cp .env.example .env
```

编辑 `.env`，至少配置：

```env
SUB2API_API_KEY=你的Sub2API_API_Key
SUB2API_BASE_URL=https://your-sub2api.example.com/v1
OPENAI_CHAT_ENDPOINT=auto
DATABASE_URL=postgresql://用户名:密码@主机:5432/aichat
JWT_SECRET=替换为随机强密钥
ADMIN_EMAILS=admin@example.com
```

3. 初始化数据库：

```bash
npx prisma migrate deploy
```

4. 启动开发服务：

```bash
npm run dev
```

访问地址：`http://localhost:3000`

## Docker 部署

本项目第一版不会在 `docker-compose.yml` 中创建 PostgreSQL，也不强依赖 Redis。请先准备已有 PostgreSQL，并创建数据库，例如 `aichat`。

1. 准备 `.env`：

```bash
cp .env.example .env
```

如果 PostgreSQL 在宿主机上，Docker 容器内可使用：

```env
DATABASE_URL=postgresql://postgres:postgres@host.docker.internal:5432/aichat
```

如果 PostgreSQL 在其他服务器上，使用该服务器的内网或公网地址：

```env
DATABASE_URL=postgresql://postgres:postgres@10.0.0.12:5432/aichat
```

2. 构建并启动：

```bash
docker compose up -d --build
```

3. 执行 Prisma migration。migration 会通过 `.env` 中的 `DATABASE_URL` 连接你的外部 PostgreSQL：

```bash
docker compose exec app npx prisma migrate deploy
```

4. 查看日志：

```bash
docker compose logs -f app
```

访问地址：`http://服务器IP:3000`

## 环境变量

| 变量 | 说明 |
| --- | --- |
| `SUB2API_API_KEY` | Sub2API API Key，优先于 `OPENAI_API_KEY` 使用，只能放在服务端 `.env` |
| `SUB2API_BASE_URL` | Sub2API OpenAI 兼容接口地址 |
| `OPENAI_CHAT_ENDPOINT` | 对话接口兼容模式：`auto`、`responses` 或 `chat_completions`，默认 `auto` |
| `OPENAI_API_KEY` | 兼容保留的 OpenAI API Key；未配置 `SUB2API_API_KEY` 时才会使用 |
| `OPENAI_MODEL` | 默认对话模型，页面首次进入时选中 |
| `OPENAI_CHAT_MODELS` | 额外保留的对话模型兜底列表，多个模型用英文逗号分隔 |
| `OPENAI_IMAGE_MODEL` | 默认图片模型，页面首次进入时选中 |
| `OPENAI_IMAGE_MODELS` | 额外保留的图片模型兜底列表，多个模型用英文逗号分隔 |
| `OPENAI_TIMEOUT_MS` | OpenAI 请求超时时间，默认 60000 |
| `DATABASE_URL` | 外部 PostgreSQL 连接字符串 |
| `JWT_SECRET` | JWT 签名密钥，请使用随机强密钥 |
| `NEXTAUTH_URL` | 部署访问地址，保留给后续认证扩展 |
| `ADMIN_EMAILS` | 管理员邮箱列表，多个邮箱用英文逗号分隔；管理员可生成无限使用分享链接 |
| `REDIS_URL` | 第一版不使用，预留给后续 Redis 限流 |
| `RATE_LIMIT_PER_MINUTE` | 每用户每分钟 AI 请求上限，默认 10 |
| `RATE_LIMIT_PER_DAY` | 每用户每天 AI 请求上限，默认 200 |

生成随机 JWT 密钥：

```bash
openssl rand -base64 32
```

## AI Provider API Key 配置

优先把 `SUB2API_API_KEY` 与 `SUB2API_BASE_URL` 写入 `.env` 或服务器环境变量；如果不走 Sub2API，才使用 `OPENAI_API_KEY`。不要在前端代码、浏览器控制台、公开仓库或 Docker 镜像构建参数中写入 Key。

`SUB2API_BASE_URL` 可以写到域名或 `/v1`，服务端会自动补齐 `/v1`。`OPENAI_CHAT_ENDPOINT=auto` 会在 `responses` 与 `chat_completions` 之间自动兼容；如果你的 Sub2API 版本只支持其中一个端点，可以显式写 `responses` 或 `chat_completions`。

本项目所有 OpenAI 请求都经过后端 API：

- `POST /api/chat`
- `POST /api/images/generate`

前端不会直接调用 OpenAI。

## 数据库初始化

项目包含 Prisma schema 和 migration 文件。首次部署或升级后执行：

```bash
npx prisma migrate deploy
```

Docker 中执行：

```bash
docker compose exec app npx prisma migrate deploy
```

## 常见问题

### 容器连不上宿主机 PostgreSQL

确认 `.env` 使用了：

```env
DATABASE_URL=postgresql://postgres:postgres@host.docker.internal:5432/aichat
```

并确认宿主机 PostgreSQL 监听地址允许容器访问。Linux 服务器上可能还需要调整 PostgreSQL 的 `listen_addresses`、`pg_hba.conf` 和防火墙。

### Prisma migration 失败

先确认数据库已存在，并检查 `DATABASE_URL` 的用户名、密码、主机、端口、数据库名是否正确：

```bash
docker compose exec app npx prisma db pull
```

### 登录后仍跳转登录页

确认 `JWT_SECRET` 已配置，且启动后没有频繁更换。更换 `JWT_SECRET` 会让旧登录态失效。

### OpenAI 请求失败

检查：

- `SUB2API_API_KEY` 或 `OPENAI_API_KEY` 是否正确
- OpenAI 账户是否有可用额度
- 服务器是否能访问 OpenAI API
- 模型名是否可用

模型选择器会优先基于当前服务端 AI Provider Key 调用兼容的 Models API 自动发现可见模型，并按聊天/图片用途做保守筛选；环境变量列表用于追加显式保留项和远程发现失败时的兜底。

### 图片无法显示

`gpt-image-1` 通常返回 base64，项目会保存为 `data:image/png;base64,...` 并直接展示。如果使用返回 URL 的图片模型，请确认 URL 未过期。

## Nginx 反向代理示例

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;

        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

## 主要目录

```text
src/app/api              后端 API Routes
src/app/chat             对话页面
src/app/images           图片生成页面
src/app/settings         设置页面
src/components           前端组件
src/lib                  认证、OpenAI、Prisma、限流等服务端工具
prisma/schema.prisma     Prisma 数据模型
prisma/migrations        数据库 migration
```
