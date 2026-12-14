# Docker Hub returned 403 for node:20-bookworm-slim on this network.
# Arvan's public mirror serves the same official image.
FROM docker.arvancloud.ir/library/node:20-bookworm-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ ca-certificates curl \
  && mkdir -p /app/fonts /app/data \
  && (curl -fsSL -o /app/fonts/Vazirmatn-Regular.ttf \
      "https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/ttf/Vazirmatn-Regular.ttf" \
    || curl -fsSL -o /app/fonts/Vazirmatn-Regular.ttf \
      "https://github.com/rastikerdar/vazirmatn/raw/v33.003/fonts/ttf/Vazirmatn-Regular.ttf" \
    || rm -f /app/fonts/Vazirmatn-Regular.ttf) \
  && apt-get purge -y curl \
  && apt-get autoremove -y \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json* ./
RUN npm install --omit=dev

COPY server ./server
COPY public ./public

ENV PORT=3434
ENV DATA_DIR=/app/data
ENV TRUST_PROXY=1

EXPOSE 3434

CMD ["node", "server/index.js"]
