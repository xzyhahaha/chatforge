# ChatForge 部署文档：连接已有 Docker Compose PostgreSQL

本文档适用于你的 PostgreSQL 已经通过另一个 `docker compose` 部署好的情况。

当前 ChatForge 的 `docker-compose.yml` 只启动 `app` 服务，不会再创建 PostgreSQL。

## 1. 需要打包吗？

使用 Docker 部署时，不需要手动打包 `.next`，也不需要上传 `node_modules`。

你只需要上传源码：

```text
src/
prisma/
public/
package.json
package-lock.json
Dockerfile
docker-compose.yml
.env.example
next.config.ts
tsconfig.json
postcss.config.mjs
README.md
DEPLOY.md
```

不要上传：

```text
node_modules/
.next/
.env
```

Docker 会在服务器上自动安装依赖并构建项目。

## 一键部署脚本

仓库提供 `deploy-docker.sh`。把 `chatforge-docker.zip` 上传到服务器后，执行：

```bash
chmod +x deploy-docker.sh
./deploy-docker.sh
```

脚本会自动：

- 解压 Docker 部署包
- 备份并保留已有 `.env`
- 检查 Docker、Compose 和关键环境变量
- 自动识别 PostgreSQL 容器及其 Docker 网络
- 自动写入 `CHATFORGE_DB_NETWORK`，让 ChatForge 容器加入同一网络
- 执行 `docker compose up -d --build`
- 输出容器状态和常用维护命令

如果压缩包不在当前目录，可以显式传入路径：

```bash
./deploy-docker.sh /opt/chatforge/chatforge-docker.zip
```

如果服务器上存在多个 PostgreSQL 容器，显式指定目标容器：

```bash
POSTGRES_CONTAINER=postgres ./deploy-docker.sh
```

## 2. 推荐部署方式

因为 PostgreSQL 也是 Docker Compose 部署的，推荐做法是：

1. 找到 PostgreSQL 容器所在的 Docker 网络
2. 让 ChatForge 的 app 容器加入同一个网络
3. `DATABASE_URL` 使用 PostgreSQL 的服务名或容器名连接

这样不需要把 PostgreSQL 暴露到公网，也不依赖 `host.docker.internal`。

## 3. 查看 PostgreSQL 容器信息

在服务器执行：

```bash
docker ps
```

你会看到类似：

```text
CONTAINER ID   IMAGE         NAMES
xxxxxx         postgres:16   postgres
```

假设 PostgreSQL 容器名是：

```text
postgres
```

如果你的容器名不是 `postgres`，后面的命令要替换成你的实际容器名。

## 4. 找 PostgreSQL 所在 Docker 网络

执行：

```bash
docker inspect postgres --format '{{json .NetworkSettings.Networks}}'
```

输出可能类似：

```json
{"pg_default":{"IPAMConfig":null,"Links":null,"Aliases":["postgres","db"],"NetworkID":"..."}}
```

这里的网络名就是：

```text
pg_default
```

也可以用下面命令查看所有网络：

```bash
docker network ls
```

Docker Compose 默认网络通常叫：

```text
项目目录名_default
```

例如：

```text
postgres_default
pg_default
database_default
```

## 5. 修改 ChatForge 的 docker-compose.yml

进入 ChatForge 项目目录：

```bash
cd /opt/chatforge
```

编辑：

```bash
nano docker-compose.yml
```

推荐配置如下。把 `pg_default` 改成你实际查到的 PostgreSQL 网络名：

```yaml
services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: chatforge-app
    env_file:
      - .env
    ports:
      - "3000:3000"
    networks:
      - postgres_net
    restart: unless-stopped

networks:
  postgres_net:
    external: true
    name: pg_default
```

说明：

- `postgres_net` 是 ChatForge 里自定义的网络别名
- `name: pg_default` 必须改成你的 PostgreSQL compose 网络名
- 这样 app 容器可以直接访问 PostgreSQL 容器

## 6. 确认 PostgreSQL 服务名或容器名

如果你的 PostgreSQL 原来的 compose 文件大概是这样：

```yaml
services:
  postgres:
    image: postgres:16
```

那么同网络内可以使用服务名：

```text
postgres
```

如果服务名是 `db`：

```yaml
services:
  db:
    image: postgres:16
```

那么同网络内可以使用：

```text
db
```

如果不确定，用这个命令看网络别名：

```bash
docker inspect postgres --format '{{json .NetworkSettings.Networks}}'
```

输出里的 `Aliases` 一般包含可连接的名字。

## 7. 进入 PostgreSQL 创建数据库

假设 PostgreSQL 容器名是 `postgres`，执行：

```bash
docker exec -it postgres psql -U postgres
```

如果你的默认超级用户不是 `postgres`，改成你的实际用户：

```bash
docker exec -it postgres psql -U 你的PostgreSQL用户
```

进入后会看到：

```text
postgres=#
```

创建数据库：

```sql
CREATE DATABASE aichat;
```

创建业务用户：

```sql
CREATE USER aichat_user WITH ENCRYPTED PASSWORD '请换成强密码';
```

授权数据库：

```sql
GRANT ALL PRIVILEGES ON DATABASE aichat TO aichat_user;
```

连接到新数据库：

```sql
\c aichat
```

授权 public schema：

```sql
GRANT ALL ON SCHEMA public TO aichat_user;
ALTER SCHEMA public OWNER TO aichat_user;
```

查看数据库：

```sql
\l
```

查看用户：

```sql
\du
```

退出：

```sql
\q
```

## 8. 如果数据库或用户已存在怎么办？

如果执行 `CREATE DATABASE aichat;` 提示已存在，可以跳过。

如果用户已存在，可以改密码：

```sql
ALTER USER aichat_user WITH ENCRYPTED PASSWORD '新的强密码';
```

重新授权：

```sql
GRANT ALL PRIVILEGES ON DATABASE aichat TO aichat_user;
\c aichat
GRANT ALL ON SCHEMA public TO aichat_user;
ALTER SCHEMA public OWNER TO aichat_user;
```

## 9. 编写 ChatForge 的 .env

进入 ChatForge 项目目录：

```bash
cd /opt/chatforge
cp .env.example .env
nano .env
```

如果 PostgreSQL 服务名是 `postgres`，推荐这样写：

```env
SUB2API_API_KEY=你的Sub2API_API_Key
SUB2API_BASE_URL=https://your-sub2api.example.com/v1
OPENAI_API_KEY=
OPENAI_CHAT_ENDPOINT=auto
OPENAI_MODEL=gpt-4.1-mini
OPENAI_IMAGE_MODEL=gpt-image-1.5
OPENAI_CHAT_MODELS=gpt-4.1-mini,gpt-4.1,gpt-4o-mini
OPENAI_IMAGE_MODELS=gpt-image-1.5,gpt-image-1,gpt-image-1-mini
OPENAI_TIMEOUT_MS=60000

DATABASE_URL=postgresql://aichat_user:请换成强密码@postgres:5432/aichat

JWT_SECRET=请替换成随机强密钥
NEXTAUTH_URL=http://你的服务器IP:3000

REDIS_URL=

RATE_LIMIT_PER_MINUTE=10
RATE_LIMIT_PER_DAY=200
```

如果 PostgreSQL 服务名是 `db`，则改成：

```env
DATABASE_URL=postgresql://aichat_user:请换成强密码@db:5432/aichat
```

生成 `JWT_SECRET`：

```bash
openssl rand -base64 32
```

注意：

- `.env` 不要提交到 Git
- `SUB2API_API_KEY` 或 `OPENAI_API_KEY` 只保存在服务器 `.env`
- `OPENAI_MODEL` 和 `OPENAI_IMAGE_MODEL` 是默认选中模型
- 页面会基于当前服务端 AI Provider Key 自动读取兼容接口可见模型，再按聊天/图片用途做保守筛选
- `OPENAI_CHAT_MODELS` 和 `OPENAI_IMAGE_MODELS` 作为显式追加项与远程发现失败时的兜底，多个模型用英文逗号分隔
- `DATABASE_URL` 的主机名必须是 app 容器能访问到的 PostgreSQL 服务名或容器名
- 如果密码里有特殊字符，例如 `@`、`#`、`/`、`:`，需要 URL 编码

常见 URL 编码：

```text
@  -> %40
#  -> %23
/  -> %2F
:  -> %3A
```

## 10. 测试 app 容器能否连 PostgreSQL

先构建启动 app：

```bash
docker compose up -d --build
```

查看容器：

```bash
docker compose ps
```

进入 app 容器测试 Prisma 连接：

```bash
docker compose exec app npx prisma db pull
```

如果能正常拉取数据库结构，说明 `DATABASE_URL` 和网络连接正常。

如果数据库是空的，`db pull` 可能只显示没有模型或空库；这不是问题，下一步 migration 会建表。

## 11. 执行 Prisma migration

首次部署必须执行：

```bash
docker compose exec app npx prisma migrate deploy
```

查看 migration 状态：

```bash
docker compose exec app npx prisma migrate status
```

如果成功，会在数据库中创建这些表：

```text
User
Conversation
Message
ImageGeneration
RateLimitEvent
_prisma_migrations
```

## 12. 启动和查看日志

启动：

```bash
docker compose up -d --build
```

查看日志：

```bash
docker compose logs -f app
```

重启：

```bash
docker compose restart app
```

停止：

```bash
docker compose down
```

## 13. 访问网站

浏览器访问：

```text
http://你的服务器IP:3000
```

登录页：

```text
http://你的服务器IP:3000/login
```

注册账号后访问：

```text
/chat
/images
/settings
```

## 14. 备选方案：通过宿主机端口连接 PostgreSQL

如果你不想让 ChatForge 加入 PostgreSQL 的 Docker 网络，也可以通过宿主机端口连接。

前提是 PostgreSQL compose 暴露了端口，例如：

```yaml
services:
  postgres:
    image: postgres:16
    ports:
      - "5432:5432"
```

ChatForge 的 `docker-compose.yml` 保持：

```yaml
extra_hosts:
  - "host.docker.internal:host-gateway"
```

`.env` 使用：

```env
DATABASE_URL=postgresql://aichat_user:请换成强密码@host.docker.internal:5432/aichat
```

这种方式简单，但 PostgreSQL 端口可能暴露在宿主机上。生产环境更推荐同 Docker 网络连接。

## 15. 配置 Nginx 反向代理

安装 Nginx：

```bash
sudo apt update
sudo apt install -y nginx
```

创建配置：

```bash
sudo nano /etc/nginx/sites-available/chatforge
```

写入：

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

启用：

```bash
sudo ln -s /etc/nginx/sites-available/chatforge /etc/nginx/sites-enabled/chatforge
sudo nginx -t
sudo systemctl reload nginx
```

访问：

```text
http://your-domain.com
```

## 16. 配置 HTTPS

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

检查续期：

```bash
sudo certbot renew --dry-run
```

HTTPS 配好后，建议修改 `.env`：

```env
NEXTAUTH_URL=https://your-domain.com
```

然后重启：

```bash
docker compose up -d --build
```

## 17. 更新版本

如果用 Git：

```bash
cd /opt/chatforge
git pull
docker compose up -d --build
docker compose exec app npx prisma migrate deploy
docker compose logs -f app
```

如果用压缩包：

```bash
cd /opt/chatforge
cp .env /tmp/chatforge.env.backup
# 覆盖源码
cp /tmp/chatforge.env.backup .env
docker compose up -d --build
docker compose exec app npx prisma migrate deploy
docker compose logs -f app
```

## 18. 常见问题

### 18.1 app 连接不上 PostgreSQL

先确认 app 是否加入了 PostgreSQL 网络：

```bash
docker inspect chatforge-app --format '{{json .NetworkSettings.Networks}}'
```

确认 PostgreSQL 网络名：

```bash
docker inspect postgres --format '{{json .NetworkSettings.Networks}}'
```

两个输出里应该有同一个网络。

### 18.2 DATABASE_URL 主机名写什么？

优先使用 PostgreSQL compose 的服务名。

例如 PostgreSQL compose：

```yaml
services:
  postgres:
    image: postgres:16
```

则：

```env
DATABASE_URL=postgresql://aichat_user:密码@postgres:5432/aichat
```

如果服务名是：

```yaml
services:
  db:
    image: postgres:16
```

则：

```env
DATABASE_URL=postgresql://aichat_user:密码@db:5432/aichat
```

### 18.3 migration 报权限不足

进入 PostgreSQL：

```bash
docker exec -it postgres psql -U postgres
```

执行：

```sql
GRANT ALL PRIVILEGES ON DATABASE aichat TO aichat_user;
\c aichat
GRANT ALL ON SCHEMA public TO aichat_user;
ALTER SCHEMA public OWNER TO aichat_user;
\q
```

再执行：

```bash
docker compose exec app npx prisma migrate deploy
```

### 18.4 端口 3000 被占用

修改 ChatForge 的 `docker-compose.yml`：

```yaml
ports:
  - "3001:3000"
```

重启：

```bash
docker compose up -d --build
```

访问：

```text
http://你的服务器IP:3001
```

### 18.5 OpenAI 请求失败

检查环境变量：

```bash
docker compose exec app printenv | grep OPENAI
```

常见原因：

- `SUB2API_API_KEY` 或 `OPENAI_API_KEY` 错误
- OpenAI 账户余额不足
- 服务器无法访问 OpenAI
- 模型名不可用
- 达到限流阈值

### 18.6 登录后跳回登录页

检查：

```bash
docker compose exec app printenv | grep JWT_SECRET
```

如果改过 `JWT_SECRET`，旧登录态会失效，需要重新登录。

## 19. 完整部署示例

假设：

- PostgreSQL 容器名：`postgres`
- PostgreSQL compose 网络名：`pg_default`
- PostgreSQL 服务名：`postgres`
- ChatForge 部署目录：`/opt/chatforge`

### 19.1 创建数据库

```bash
docker exec -it postgres psql -U postgres
```

执行：

```sql
CREATE DATABASE aichat;
CREATE USER aichat_user WITH ENCRYPTED PASSWORD 'StrongPasswordHere';
GRANT ALL PRIVILEGES ON DATABASE aichat TO aichat_user;
\c aichat
GRANT ALL ON SCHEMA public TO aichat_user;
ALTER SCHEMA public OWNER TO aichat_user;
\q
```

### 19.2 配置 ChatForge 网络

`docker-compose.yml`：

```yaml
services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: chatforge-app
    env_file:
      - .env
    ports:
      - "3000:3000"
    networks:
      - postgres_net
    restart: unless-stopped

networks:
  postgres_net:
    external: true
    name: pg_default
```

### 19.3 配置 .env

```env
SUB2API_API_KEY=你的Sub2API_API_Key
SUB2API_BASE_URL=https://your-sub2api.example.com/v1
OPENAI_API_KEY=
OPENAI_CHAT_ENDPOINT=auto
OPENAI_MODEL=gpt-4.1-mini
OPENAI_IMAGE_MODEL=gpt-image-1.5
OPENAI_CHAT_MODELS=gpt-4.1-mini,gpt-4.1,gpt-4o-mini
OPENAI_IMAGE_MODELS=gpt-image-1.5,gpt-image-1,gpt-image-1-mini
OPENAI_TIMEOUT_MS=60000
DATABASE_URL=postgresql://aichat_user:StrongPasswordHere@postgres:5432/aichat
JWT_SECRET=用openssl生成的随机字符串
NEXTAUTH_URL=http://你的服务器IP:3000
REDIS_URL=
RATE_LIMIT_PER_MINUTE=10
RATE_LIMIT_PER_DAY=200
```

### 19.4 启动

```bash
cd /opt/chatforge
docker compose up -d --build
docker compose exec app npx prisma migrate deploy
docker compose logs -f app
```

访问：

```text
http://你的服务器IP:3000
```
