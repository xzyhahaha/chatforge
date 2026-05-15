#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$SCRIPT_DIR"

APP_DIR="${APP_DIR:-/opt/chatforge}"
ZIP_PATH="${1:-chatforge-docker.zip}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.yml}"
POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-}"

log() {
  printf '\n[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*"
}

fail() {
  printf '\n部署失败：%s\n' "$*" >&2
  exit 1
}

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || fail "缺少命令：$1。"
}

require_env_key() {
  local key="$1"
  grep -q "^${key}=" .env || fail ".env 中缺少 ${key}。"
}

require_ai_provider_key() {
  grep -Eq '^(SUB2API_API_KEY|OPENAI_API_KEY)=.+$' .env || fail ".env 中缺少 SUB2API_API_KEY 或 OPENAI_API_KEY。"
}

read_env_value() {
  local key="$1"
  grep -m1 "^${key}=" .env | cut -d= -f2-
}

upsert_env_value() {
  local key="$1"
  local value="$2"

  if grep -q "^${key}=" .env; then
    sed -i "s#^${key}=.*#${key}=${value}#" .env
  else
    printf '\n%s=%s\n' "$key" "$value" >> .env
  fi
}

extract_database_host() {
  local database_url="$1"
  printf '%s\n' "$database_url" | sed -E 's#^[A-Za-z0-9+.-]+://([^/@]+@)?([^:/?]+).*#\2#'
}

detect_postgres_container() {
  local database_host="$1"
  local candidates=()

  if [[ -n "$POSTGRES_CONTAINER" ]]; then
    docker inspect "$POSTGRES_CONTAINER" >/dev/null 2>&1 || fail "找不到指定的 PostgreSQL 容器：$POSTGRES_CONTAINER。"
    printf '%s\n' "$POSTGRES_CONTAINER"
    return
  fi

  if [[ -n "$database_host" ]] && docker inspect "$database_host" >/dev/null 2>&1; then
    printf '%s\n' "$database_host"
    return
  fi

  mapfile -t candidates < <(
    docker ps --format '{{.Names}} {{.Image}}' |
      awk 'tolower($2) ~ /(^|\/)postgres(:|$)/ { print $1 }'
  )

  if [[ "${#candidates[@]}" -eq 1 ]]; then
    printf '%s\n' "${candidates[0]}"
    return
  fi

  if [[ "${#candidates[@]}" -gt 1 ]]; then
    fail "检测到多个 PostgreSQL 容器，请使用 POSTGRES_CONTAINER=容器名 ./deploy-docker.sh 明确指定。"
  fi

  fail "未检测到 PostgreSQL 容器。请确认数据库容器正在运行，或用 POSTGRES_CONTAINER=容器名 显式指定。"
}

detect_postgres_network() {
  local container_name="$1"
  local networks=()

  mapfile -t networks < <(
    docker inspect "$container_name" \
      --format '{{range $name, $_ := .NetworkSettings.Networks}}{{println $name}}{{end}}'
  )

  for network_name in "${networks[@]}"; do
    if [[ "$network_name" != "bridge" ]]; then
      printf '%s\n' "$network_name"
      return
    fi
  done

  if [[ "${#networks[@]}" -gt 0 ]]; then
    printf '%s\n' "${networks[0]}"
  fi
}

if [[ ! -f "$ZIP_PATH" ]]; then
  fail "找不到压缩包：$ZIP_PATH。请把 Docker 部署包上传到当前目录，或把压缩包路径作为第一个参数传入。"
fi

need_cmd docker
need_cmd unzip

docker compose version >/dev/null 2>&1 || fail "当前 Docker 未启用 compose 子命令。"

log "准备部署目录：$APP_DIR"
mkdir -p "$APP_DIR"

if [[ -f "$APP_DIR/.env" ]]; then
  log "备份现有 .env"
  cp "$APP_DIR/.env" "$APP_DIR/.env.backup.$(date '+%Y%m%d%H%M%S')"
  cp "$APP_DIR/.env" /tmp/chatforge.env.current
fi

log "解压 Docker 部署包：$ZIP_PATH"
set +e
unzip -o "$ZIP_PATH" -d "$APP_DIR" >/dev/null
unzip_status=$?
set -e

if [[ "$unzip_status" -gt 1 ]]; then
  fail "解压部署包失败，unzip 返回码：$unzip_status。"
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

已生成 .env，请先编辑配置后重新运行脚本：

  nano /opt/chatforge/.env

至少需要配置：
  SUB2API_API_KEY
  SUB2API_BASE_URL
  DATABASE_URL
  JWT_SECRET
  NEXTAUTH_URL

MSG
  exit 0
fi

require_ai_provider_key
require_env_key "DATABASE_URL"
require_env_key "JWT_SECRET"
require_env_key "NEXTAUTH_URL"

if [[ ! -f "$COMPOSE_FILE" ]]; then
  fail "找不到 $COMPOSE_FILE。请确认上传的是 Docker 部署包。"
fi

database_url="$(read_env_value "DATABASE_URL")"
database_host="$(extract_database_host "$database_url")"
postgres_container="$(detect_postgres_container "$database_host")"
postgres_network="$(detect_postgres_network "$postgres_container")"

if [[ -z "$postgres_network" ]]; then
  fail "未能识别 PostgreSQL 容器 $postgres_container 所在的 Docker 网络。"
fi

upsert_env_value "CHATFORGE_DB_NETWORK" "$postgres_network"
log "已接入 PostgreSQL Docker 网络：$postgres_network（容器：$postgres_container）"

log "构建并启动 Docker 服务"
docker compose -f "$COMPOSE_FILE" up -d --build

log "查看容器状态"
docker compose -f "$COMPOSE_FILE" ps

cat <<MSG

部署完成。

常用命令：
  docker compose -f $COMPOSE_FILE ps
  docker logs -f chatforge-app
  docker compose -f $COMPOSE_FILE restart
  docker compose -f $COMPOSE_FILE down

访问地址：
  http://服务器IP:3000

MSG
