FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
COPY admin/package.json ./admin/package.json
COPY databaz/package.json ./databaz/package.json
RUN npm install --workspace admin --include-workspace-root=false
COPY admin ./admin
COPY shared ./shared
ARG VITE_API_BASE_URL=http://localhost:3000
ARG VITE_PUBLIC_SITE_URL=http://localhost:5173
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_PUBLIC_SITE_URL=$VITE_PUBLIC_SITE_URL
RUN npm run build --workspace admin

FROM nginx:1.27-alpine
COPY admin/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/admin/dist /usr/share/nginx/html
EXPOSE 80
