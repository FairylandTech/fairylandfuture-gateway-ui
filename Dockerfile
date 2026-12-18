# syntax=docker/dockerfile:1
# 管理前端:构建出的静态文件由不以 root 运行的 nginx 提供,监听 8080,只用 HTTP。
# 产物与 CPU 架构无关,只在构建机器的架构上构建一次,多架构镜像共用
FROM --platform=$BUILDPLATFORM node:26-alpine AS build
WORKDIR /src
# Node 25 起不再自带 corepack。pnpm 的版本由 package.json 的 packageManager 固定
RUN npm install --global corepack@latest && corepack enable pnpm
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store
COPY index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json ./
COPY scripts/security-headers.ts scripts/
COPY public public
COPY src src
RUN pnpm build

# nginx 官方的非 root 镜像,以 UID 101 运行。原来的 nginxinc/ 已停止更新
FROM nginx/nginx-unprivileged:stable-alpine-slim
# manager 的地址。默认是 gateway 的 docker-compose.yml 里的 manager 容器
ENV MANAGER_URL=http://manager:8080
# 让 nginx 镜像从 /etc/resolv.conf 取得 DNS 服务器,写入 NGINX_LOCAL_RESOLVERS,用于每次请求时解析 manager
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
COPY deploy/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY deploy/nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /src/dist /usr/share/nginx/html
EXPOSE 8080
