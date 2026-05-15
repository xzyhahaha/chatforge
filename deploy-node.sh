#!/usr/bin/env bash
set -Eeuo pipefail

# ChatForge 非 Docker 一键部署脚本。
# 用法：
#   ./deploy-node.sh
#   APP_DIR=/opt/chatforge APP_NAME=chatforge PORT=3000 ./deploy-node.sh

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$SCRIPT_DIR"

APP_NAME="${APP_NAME:-chatforge}"
APP_DIR="${APP_DIR:-/opt/chatforge}"
PORT="${PORT:-3000}"
ZIP_PATH="${1:-chatforge-source.zip}"

log() {
  printf '\n[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*"
}

fail() {
  printf '\n部署失败：%s\n' "$*" >&2
  exit 1
}

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || fail "缺少命令：$1。请先安装后再运行。"
}

if [[ ! -f "$ZIP_PATH" ]]; then
  fail "找不到压缩包：$ZIP_PATH。请把 chatforge-source.zip 上传到当前目录，或把压缩包路径作为第一个参数传入。"
fi

need_cmd node
need_cmd npm
need_cmd unzip

log "Node 版本：$(node -v)"
log "npm 版本：$(npm -v)"

if ! command -v pm2 >/dev/null 2>&1; then
  log "未检测到 PM2，开始全局安装。"
  npm install -g pm2
fi

log "准备部署目录：$APP_DIR"
mkdir -p "$APP_DIR"

if [[ -f "$APP_DIR/.env" ]]; then
  log "备份现有 .env"
  cp "$APP_DIR/.env" "$APP_DIR/.env.backup.$(date '+%Y%m%d%H%M%S')"
  cp "$APP_DIR/.env" /tmp/chatforge.env.current
fi

log "解压源码包：$ZIP_PATH"
set +e
unzip -o "$ZIP_PATH" -d "$APP_DIR" >/dev/null
unzip_status=$?
set -e

if [[ "$unzip_status" -gt 1 ]]; then
  fail "解压源码包失败，unzip 返回码：$unzip_status。"
fi

if [[ "$unzip_status" -eq 1 ]]; then
  log "unzip 返回了非致命压缩包警告，继续后续部署。"
fi

if [[ -f /tmp/chatforge.env.current ]]; then
  cp /tmp/chatforge.env.current "$APP_DIR/.env"
  rm -f /tmp/chatforge.env.current
fi

cd "$APP_DIR"

if [[ ! -f ".env" ]]; then
  if [[ -f ".env.example" ]]; then
    cp .env.example .env
  fi

  cat <<'MSG'

已生成 .env，请先编辑配置后重新运行本脚本：

  nano /opt/chatforge/.env

至少需要配置：
  SUB2API_API_KEY
  SUB2API_BASE_URL
  DATABASE_URL
  JWT_SECRET
  NEXTAUTH_URL

如果 PostgreSQL 是 Docker Compose 部署，并且映射了 5432 端口，DATABASE_URL 通常写：
  postgresql://aichat_user:你的密码@127.0.0.1:5432/aichat

MSG
  exit 0
fi

if ! grep -q '^DATABASE_URL=' .env; then
  fail ".env 中缺少 DATABASE_URL。"
fi

if ! grep -q '^JWT_SECRET=' .env; then
  fail ".env 中缺少 JWT_SECRET。"
fi

if ! grep -Eq '^(SUB2API_API_KEY|OPENAI_API_KEY)=.+$' .env; then
  fail ".env 中缺少 SUB2API_API_KEY 或 OPENAI_API_KEY。"
fi

log "安装依赖"
if [[ -f package-lock.json ]]; then
  npm ci
else
  npm install
fi

log "执行 Prisma migration"
npx prisma migrate deploy

log "构建 Next.js 项目"
npm run build

log "启动或重启 PM2 服务：$APP_NAME，端口：$PORT"
if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
  PORT="$PORT" pm2 restart "$APP_NAME" --update-env
else
  PORT="$PORT" pm2 start npm --name "$APP_NAME" -- run start
fi

pm2 save

log "部署完成"
pm2 status "$APP_NAME"

cat <<MSG

访问地址：
  http://服务器IP:${PORT}

常用命令：
  pm2 logs ${APP_NAME}
  pm2 restart ${APP_NAME}
  pm2 stop ${APP_NAME}

MSG
