#!/usr/bin/env bash
# 镜像的冒烟检查:构建镜像,在没有 manager 的情况下启动容器,检查页面、静态资源、健康检查、
# 安全响应头和缓存设置。需要 Docker 和 curl。
#
#   ./scripts/smoke-image.sh            构建并检查
#   IMAGE=镜像名 ./scripts/smoke-image.sh   检查已经构建好的镜像,不再构建
set -euo pipefail

cd "$(dirname "$0")/.."

IMAGE="${IMAGE:-}"
PORT="${SMOKE_PORT:-18089}"
CONTAINER="fairylandfuture-gateway-ui-smoke-$$"
BASE="http://127.0.0.1:${PORT}"
failures=0

if [ -z "$IMAGE" ]; then
  IMAGE="fairylandfuture-gateway-ui:smoke"
  echo "构建镜像 $IMAGE"
  docker build --tag "$IMAGE" .
fi

cleanup() {
  docker rm --force "$CONTAINER" >/dev/null 2>&1 || true
}
trap cleanup EXIT

# 没有 manager:MANAGER_URL 指向一个解析不了的主机名
docker run --detach --name "$CONTAINER" --publish "127.0.0.1:${PORT}:8080" \
  --env MANAGER_URL=http://manager:8080 "$IMAGE" >/dev/null

echo "等待容器启动"
for _ in $(seq 1 30); do
  if curl --silent --fail "$BASE/healthz" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

pass() { echo "  ✓ $1"; }
fail() {
  echo "  ✗ $1"
  failures=$((failures + 1))
}

# 返回状态码
status_of() { curl --silent --output /dev/null --write-out '%{http_code}' "$BASE$1"; }
# 返回某个响应头的值
header_of() {
  curl --silent --output /dev/null --dump-header - "$BASE$1" |
    tr -d '\r' | awk -v name="$(echo "$2" | tr '[:upper:]' '[:lower:]')" -F': ' 'tolower($1) == name { print $2 }'
}
expect_status() {
  local path=$1 expected=$2 actual
  actual=$(status_of "$path")
  if [ "$actual" = "$expected" ]; then pass "$path 返回 $expected"; else fail "$path 应该返回 $expected,实际是 $actual"; fi
}
expect_header() {
  local path=$1 name=$2 pattern=$3 actual
  actual=$(header_of "$path" "$name")
  if [[ "$actual" == *"$pattern"* ]]; then pass "$path 的 $name 包含 $pattern"; else fail "$path 的 $name 应该包含 $pattern,实际是 '$actual'"; fi
}

echo "检查容器 $CONTAINER"

if [ "$(docker inspect --format '{{.State.Running}}' "$CONTAINER")" = "true" ]; then
  pass "没有 manager 时容器可以启动"
else
  fail "容器没有运行"
  docker logs "$CONTAINER" || true
fi

user=$(docker exec "$CONTAINER" id -u)
if [ "$user" != "0" ]; then pass "不以 root 运行(UID $user)"; else fail "以 root 运行"; fi

expect_status /healthz 200
for path in / /sites /zh-CN/sites/1; do
  expect_status "$path" 200
  if curl --silent "$BASE$path" | grep -q '<div id="root">'; then pass "$path 返回页面"; else fail "$path 没有返回页面"; fi
  expect_header "$path" Cache-Control no-cache
done

expect_status /assets/x.js 404

asset=$(curl --silent "$BASE/" | grep -o '/assets/[^"]*\.js' | head -n 1)
if [ -n "$asset" ]; then
  expect_status "$asset" 200
  expect_header "$asset" Cache-Control immutable
  expect_header "$asset" Cache-Control max-age=31536000
else
  fail "页面里没有找到 /assets/ 下的脚本"
fi

expect_header / Content-Security-Policy "script-src 'self'"
expect_header / Content-Security-Policy "frame-ancestors 'none'"
expect_header / Content-Security-Policy "base-uri 'none'"
expect_header / Content-Security-Policy "form-action 'none'"
expect_header / X-Content-Type-Options nosniff
expect_header / Referrer-Policy no-referrer

api_status=$(status_of /api/v1/me)
if [[ "$api_status" =~ ^5 ]]; then
  pass "manager 不可用时 /api/v1/me 返回 $api_status"
else
  fail "manager 不可用时 /api/v1/me 应该返回 5xx,实际是 $api_status"
fi
if curl --silent "$BASE/api/v1/me" | grep -q '<div id="root">'; then
  fail "/api/v1/me 返回了页面"
else
  pass "/api/v1/me 没有返回页面"
fi

if [ "$failures" -gt 0 ]; then
  echo "冒烟检查失败:$failures 项"
  docker logs "$CONTAINER" | tail -n 30 || true
  exit 1
fi
echo "冒烟检查通过"
