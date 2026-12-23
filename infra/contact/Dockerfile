FROM node:22-alpine
WORKDIR /srv
COPY package*.json ./
RUN npm ci --ignore-scripts --omit=dev
COPY relay.mjs .
USER node
CMD ["node","relay.mjs"]
