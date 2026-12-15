FROM node:22-alpine

ENV NODE_ENV=production

WORKDIR /app/backend

COPY backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY backend/ ./
COPY frontend/ /app/frontend/

USER node

EXPOSE 3000

CMD ["node", "server.js"]
