FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app ./
RUN mkdir -p .data && chown -R node:node /app
USER node
EXPOSE 3000
CMD ["npx", "next", "start", "--hostname", "0.0.0.0"]
