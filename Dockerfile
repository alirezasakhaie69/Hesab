FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ ca-certificates curl \
  && mkdir -p /app/fonts /app/data \
  && curl -fsSL -o /app/fonts/Vazirmatn-Regular.ttf \
    "https://github.com/rastikerdar/vazirmatn/raw/v33.003/fonts/ttf/Vazirmatn-Regular.ttf" \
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
