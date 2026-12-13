FROM node:24-alpine

COPY package*.json ./
COPY prisma ./prisma
RUN npm install --verbose

COPY . .
RUN npm run build
