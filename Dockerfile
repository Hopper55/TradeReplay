FROM node:24-bookworm-slim
WORKDIR /app
RUN mkdir -p /app/data && chown node:node /app/data
COPY src ./src
COPY cloud-server.js ./
ENV NODE_ENV=production TR_BIND_HOST=0.0.0.0 PORT=8080
USER node
EXPOSE 8080
CMD ["node","cloud-server.js"]
