FROM node:24-slim
WORKDIR /srv
COPY package.json index.html manifest.webmanifest icon-192.png icon-512.png ./
COPY vendor ./vendor
COPY app ./app
CMD ["node", "app/server.js"]
