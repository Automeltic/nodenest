FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY packages/cdn/package.json ./packages/cdn/
RUN npm ci
COPY . .
RUN npm run build -w packages/cdn
EXPOSE 4001
CMD ["node", "packages/cdn/dist/index.js"]
