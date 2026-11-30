FROM node:20-alpine

WORKDIR /app

# yt-dlp + ffmpeg: enables real YouTube/Vimeo video downloads
# (/api/video/download). Without them the endpoint returns 501.
RUN apk add --no-cache ffmpeg yt-dlp

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["node", "server.js"]
