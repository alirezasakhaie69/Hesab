# Docker Hub is blocked here. Arvan mirrors the official Node image.
# Node 22 includes SQLite, so the image does not need Debian packages or a C compiler.
FROM docker.arvancloud.ir/library/node:22-bookworm-slim

WORKDIR /app

ENV NODE_OPTIONS=--experimental-sqlite
ENV PORT=3434
ENV DATA_DIR=/app/data
ENV TRUST_PROXY=1

COPY package.json package-lock.json* ./
RUN npm config set fetch-retries 5 \
  && (npm install --omit=dev --registry https://registry.npmmirror.com \
    || npm install --omit=dev)

COPY fonts ./fonts
COPY server ./server
COPY public ./public

EXPOSE 3434

CMD ["node", "server/index.js"]
