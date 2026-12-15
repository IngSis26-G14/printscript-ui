# Builds the static UI and serves it with nginx.
# Vite inlines VITE_* variables at build time, so the Auth0 settings are build arguments
# (none of them is secret: they end up in the browser bundle anyway).
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --engine-strict
COPY index.html tsconfig.json tsconfig.node.json vite.config.ts ./
COPY src ./src
COPY public ./public
ARG VITE_AUTH0_DOMAIN
ARG VITE_AUTH0_CLIENT_ID
ARG VITE_AUTH0_AUDIENCE
ARG BACKEND_URL=/api
ARG FRONTEND_URL
ENV VITE_AUTH0_DOMAIN=$VITE_AUTH0_DOMAIN \
    VITE_AUTH0_CLIENT_ID=$VITE_AUTH0_CLIENT_ID \
    VITE_AUTH0_AUDIENCE=$VITE_AUTH0_AUDIENCE \
    BACKEND_URL=$BACKEND_URL \
    FRONTEND_URL=$FRONTEND_URL
RUN test -n "$VITE_AUTH0_DOMAIN" && test -n "$VITE_AUTH0_CLIENT_ID" && test -n "$VITE_AUTH0_AUDIENCE" \
    || (echo "VITE_AUTH0_DOMAIN, VITE_AUTH0_CLIENT_ID and VITE_AUTH0_AUDIENCE build args are required" && exit 1)
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
RUN chmod 644 /usr/share/nginx/html/auth-settings.json
COPY start-nginx.sh /etc/nginx/start.sh
EXPOSE 80
CMD ["/bin/sh", "/etc/nginx/start.sh"]
