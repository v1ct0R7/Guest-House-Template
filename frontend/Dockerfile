FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
COPY admin/package.json ./admin/package.json
COPY databaz/package.json ./databaz/package.json
RUN npm install --workspace frontend --include-workspace-root=false
COPY frontend ./frontend
COPY shared ./shared
ARG VITE_API_BASE_URL=http://localhost:3000
ARG VITE_GOOGLE_CLIENT_ID=
ARG VITE_TOURISM_URL=
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
ENV VITE_TOURISM_URL=$VITE_TOURISM_URL
RUN npm run build --workspace frontend

FROM nginx:1.27-alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80
