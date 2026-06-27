FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY packages/editor/package.json ./packages/editor/
RUN npm ci
COPY . .
RUN npm run build -w packages/editor
EXPOSE 4002
CMD ["node", "packages/editor/dist/index.js"]
