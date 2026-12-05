FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Use same image for runner to avoid pulling again
FROM node:20-alpine
WORKDIR /app
COPY --from=0 /app/next.config.ts ./
COPY --from=0 /app/public ./public
COPY --from=0 /app/.next ./.next
COPY --from=0 /app/node_modules ./node_modules
COPY --from=0 /app/package.json ./package.json

EXPOSE 3000
CMD ["npm", "start"]