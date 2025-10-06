FROM node:20-slim

WORKDIR /app

COPY package*.json ./

# Install dependencies with longer timeout
RUN npm ci --omit=dev --fetch-timeout=600000 --network-timeout=600000 --registry=https://registry.npmjs.org/

COPY . .

ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=450"

EXPOSE 3000

CMD ["node", "index.js"]
