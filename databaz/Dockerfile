FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY databaz/package.json ./databaz/package.json
COPY frontend/package.json ./frontend/package.json
COPY admin/package.json ./admin/package.json
RUN npm install --workspace databaz --include-workspace-root=false --omit=dev
COPY databaz ./databaz
WORKDIR /app/databaz
EXPOSE 3000
CMD ["npm", "start"]
