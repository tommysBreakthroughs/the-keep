# Optional local / Render verification image. The AWS submission must use the
# Amplify Gen 3 deployment path in amplify.jsonc; this Docker image is not the
# competition deployment path.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.29-alpine
# Render injects PORT; the official nginx entrypoint expands this template.
ENV PORT=8080
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
