FROM node:24-slim
WORKDIR /srv
COPY package.json index.html manifest.webmanifest icon-192.png icon-512.png surroundings.json surroundings-far.json ./
COPY vendor ./vendor
COPY people ./people
COPY furniture ./furniture
COPY shop ./shop
COPY themes ./themes
COPY welcome ./welcome
COPY app ./app
CMD ["node", "app/server.js"]
