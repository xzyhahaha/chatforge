# ChatForge 非 Docker 部署文档

这份文档适用于“不使用 Docker 部署 ChatForge”，而是在 Linux 服务器上直接用 Node.js 运行 Next.js 应用。

PostgreSQL 可以继续使用你已有的 Docker Compose PostgreSQL，只要服务器上的 Node.js 进程能通过 `DATABASE_URL` 连接到 PostgreSQL 即可。

## 1. 需要怎么打包？

有两种方式。

推荐方式：上传源码到服务器，在服务器执行构建。

不推荐把本机 `.next` 直接传到服务器，因为 Windows 构建产物和 Linux 运行环境可能不一致，尤其 Prisma 会生成平台相关文件。

推荐上传：

```text
src/
prisma/
public/
package.json
package-lock.json
.env.example
next.config.ts
tsconfig.json
postcss.config.mjs
README.md
DEPLOY_NODE.md
```

不要上传：

```text
node_modules/
.next/
.env
```

## 2. Linux 服务器需要安装什么？

需要：

- Node.js 24 或 Node.js 22 LTS
- npm
- PostgreSQL 可访问
- 可访问 OpenAI API

检查：

```bash
node -v
npm -v
```

如果没有 Node.js，推荐用 NodeSource 安装 Node.js 22 LTS：

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

检查：

```bash
node -v
npm -v
```

## 3. 上传代码到服务器

### 方式 A：用 Git

```bash
cd /opt
git clone 你的仓库地址 chatforge
cd /opt/chatforge
```

后续更新：

```bash
cd /opt/chatforge
git pull
```

### 方式 B：Windows 压缩源码上传

在 Windows PowerShell：

```powershell
cd C:\Users\admin\Desktop\git-java\chatforge
Compress-Archive -Path src,prisma,public,package.json,package-lock.json,.env.example,next.config.ts,tsconfig.json,postcss.config.mjs,README.md,DEPLOY_NODE.md,deploy-node.sh -DestinationPath chatforge-source.zip -Force
```

在 Linux 上执行 `deploy-node.sh` 时，如果看到：

```text
warning:  chatforge-source.zip appears to use backslashes as path separators
```

这是 Windows 压缩包的非致命提示。脚本会继续执行后续部署步骤。

上传：

```powershell
scp chatforge-source.zip root@你的服务器IP:/opt/
```

服务器上解压：

```bash
cd /opt
mkdir -p chatforge
unzip -o chatforge-source.zip -d chatforge
cd /opt/chatforge
```

如果没有 unzip：

```bash
sudo apt update
sudo apt install -y unzip
```

## 4. PostgreSQL 是 Docker Compose 部署时怎么连接？

因为 ChatForge 不再跑在 Docker 容器里，而是直接跑在 Linux 宿主机上，所以最简单的连接方式是通过宿主机端口。

你的 PostgreSQL compose 里需要有端口映射：

```yaml
services:
  postgres:
    image: postgres:16
    ports:
      - "5432:5432"
```

如果已经有这个映射，ChatForge 的 `.env` 可以写：

```env
DATABASE_URL=postgresql://aichat_user:你的密码@127.0.0.1:5432/aichat
```

注意：非 Docker 部署时不要写 `postgres:5432`，那是 Docker 网络里的服务名。Node.js 直接运行在宿主机上时，通常写 `127.0.0.1:5432`。

## 5. 进入 PostgreSQL 创建数据库

先看 PostgreSQL 容器名：

```bash
docker ps
```

假设容器名是 `postgres`，进入数据库：

```bash
docker exec -it postgres psql -U postgres
```

如果你的超级用户不是 `postgres`，改成实际用户：

```bash
docker exec -it postgres psql -U 你的用户
```

进入后执行：

```sql
CREATE DATABASE aichat;
CREATE USER aichat_user WITH ENCRYPTED PASSWORD '请换成强密码';
GRANT ALL PRIVILEGES ON DATABASE aichat TO aichat_user;
\c aichat
GRANT ALL ON SCHEMA public TO aichat_user;
ALTER SCHEMA public OWNER TO aichat_user;
\q
```

如果数据库已存在，执行 `CREATE DATABASE` 会报错，可以跳过。

如果用户已存在，可以改密码：

```sql
ALTER USER aichat_user WITH ENCRYPTED PASSWORD '新的强密码';
```

再重新授权：

```sql
GRANT ALL PRIVILEGES ON DATABASE aichat TO aichat_user;
\c aichat
GRANT ALL ON SCHEMA public TO aichat_user;
ALTER SCHEMA public OWNER TO aichat_user;
```

## 6. 测试 PostgreSQL 连接

在 Linux 宿主机上执行：

```bash
psql "postgresql://aichat_user:你的密码@127.0.0.1:5432/aichat"
```

如果没有 `psql`：

```bash
sudo apt install -y postgresql-client
```

能进入数据库后输入：

```sql
\q
```

如果连不上，重点检查 PostgreSQL compose 是否映射了端口：

```bash
docker ps
```

看 `PORTS` 是否有：

```text
0.0.0.0:5432->5432/tcp
```

## 7. 配置 .env

在服务器项目目录：

```bash
cd /opt/chatforge
cp .env.example .env
nano .env
```

示例：

```env
SUB2API_API_KEY=你的Sub2API_API_Key
SUB2API_BASE_URL=https://your-sub2api.example.com/v1
OPENAI_API_KEY=
OPENAI_CHAT_ENDPOINT=auto

OPENAI_MODEL=gpt-4.1-mini
OPENAI_CHAT_MODELS=gpt-4.1-mini,gpt-4.1,gpt-4o-mini

OPENAI_IMAGE_MODEL=gpt-image-1.5
OPENAI_IMAGE_MODELS=gpt-image-1.5,gpt-image-1,gpt-image-1-mini

OPENAI_TIMEOUT_MS=60000

DATABASE_URL=postgresql://aichat_user:你的密码@127.0.0.1:5432/aichat

JWT_SECRET=请替换成随机强密钥
NEXTAUTH_URL=http://你的服务器IP:3000

REDIS_URL=

RATE_LIMIT_PER_MINUTE=10
RATE_LIMIT_PER_DAY=200
```

生成 JWT 密钥：

```bash
openssl rand -base64 32
```

如果密码里有特殊字符，需要 URL 编码：

```text
@  -> %40
#  -> %23
/  -> %2F
:  -> %3A
```

## 8. 安装依赖

```bash
cd /opt/chatforge
npm ci
```

如果没有 `package-lock.json`，用：

```bash
npm install
```

## 9. 初始化数据库表

```bash
npx prisma migrate deploy
```

查看状态：

```bash
npx prisma migrate status
```

## 10. 构建项目

```bash
npm run build
```

构建成功后会生成 `.next/`。

## 11. 直接启动测试

先临时启动：

```bash
npm run start
```

默认访问：

```text
http://你的服务器IP:3000
```

如果服务器防火墙未开放 3000，需要放行：

```bash
sudo ufw allow 3000/tcp
```

或者使用 Nginx 反向代理，不直接开放 3000。

## 12. 用 PM2 后台运行

安装 PM2：

```bash
sudo npm install -g pm2
```

启动：

```bash
cd /opt/chatforge
pm2 start npm --name chatforge -- run start
```

查看日志：

```bash
pm2 logs chatforge
```

查看状态：

```bash
pm2 status
```

重启：

```bash
pm2 restart chatforge
```

停止：

```bash
pm2 stop chatforge
```

设置开机自启：

```bash
pm2 save
pm2 startup
```

`pm2 startup` 会输出一行命令，复制执行它。

## 13. 指定端口启动

默认端口是 3000。

如果要改成 3001：

```bash
PORT=3001 pm2 start npm --name chatforge -- run start
```

或者临时运行：

```bash
PORT=3001 npm run start
```

## 14. 配置 Nginx

安装：

```bash
sudo apt update
sudo apt install -y nginx
```

新建配置：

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

## 15. 配置 HTTPS

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

HTTPS 配好后，把 `.env` 改成：

```env
NEXTAUTH_URL=https://your-domain.com
```

然后重启：

```bash
pm2 restart chatforge
```

## 16. 更新项目

### Git 更新

```bash
cd /opt/chatforge
git pull
npm ci
npx prisma migrate deploy
npm run build
pm2 restart chatforge
```

### 压缩包更新

先备份 `.env`：

```bash
cd /opt/chatforge
cp .env /tmp/chatforge.env.backup
```

覆盖新源码后：

```bash
cp /tmp/chatforge.env.backup /opt/chatforge/.env
cd /opt/chatforge
npm ci
npx prisma migrate deploy
npm run build
pm2 restart chatforge
```

## 17. 常见问题

### 17.1 登录时报数据库不可用

检查 `.env`：

```bash
cat .env | grep DATABASE_URL
```

测试连接：

```bash
psql "postgresql://aichat_user:你的密码@127.0.0.1:5432/aichat"
```

检查 PostgreSQL 容器是否映射端口：

```bash
docker ps
```

### 17.2 Prisma migration 权限不足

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
npx prisma migrate deploy
```

### 17.3 3000 端口被占用

查看：

```bash
sudo lsof -i :3000
```

换端口：

```bash
PORT=3001 pm2 start npm --name chatforge -- run start
```

Nginx 里也要改：

```nginx
proxy_pass http://127.0.0.1:3001;
```

### 17.4 OpenAI 不可用

检查：

```bash
cat .env | grep OPENAI
```

常见原因：

- `SUB2API_API_KEY` 或 `OPENAI_API_KEY` 错误
- 账户余额不足
- 服务器无法访问 OpenAI
- 模型名不在你的账号可用范围内
- 模型列表配置错误

### 17.5 修改 .env 后不生效

需要重启服务：

```bash
pm2 restart chatforge
```

## 18. 一套完整命令示例

```bash
cd /opt
unzip -o chatforge-source.zip -d chatforge
cd /opt/chatforge

cp .env.example .env
nano .env

npm ci
npx prisma migrate deploy
npm run build

sudo npm install -g pm2
pm2 start npm --name chatforge -- run start
pm2 save
```

访问：

```text
http://你的服务器IP:3000
```

## 19. 使用一键部署脚本

本项目提供 `deploy-node.sh`。把 `chatforge-source.zip` 和 `deploy-node.sh` 上传到服务器同一个目录后，先赋予执行权限：

```bash
chmod +x deploy-node.sh
```

然后直接执行：

```bash
./deploy-node.sh
```

默认部署到：

```text
/opt/chatforge
```

默认 PM2 服务名：

```text
chatforge
```

默认端口：

```text
3000
```

自定义目录和端口：

```bash
APP_DIR=/data/chatforge APP_NAME=chatforge PORT=3001 ./deploy-node.sh
```

首次运行如果没有 `.env`，脚本会自动生成 `/opt/chatforge/.env` 并退出。你需要编辑：

```bash
nano /opt/chatforge/.env
```

填好后重新执行：

```bash
./deploy-node.sh
```
