FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY packages/registry/package.json ./packages/registry/
RUN npm ci
COPY . .
RUN npm run build -w packages/registry
EXPOSE 4000
CMD ["node", "packages/registry/dist/index.js"]
