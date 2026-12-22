# stage 1 - build the app
FROM node:24-alpine AS builder

ARG VITE_BASE
ARG VITE_API

WORKDIR /app

COPY package.json yarn.lock ./

RUN yarn install --frozen-lockfile

COPY . .

RUN yarn build

# stage 2 - build final image
FROM nginx:1.30-alpine

ARG VERSION

LABEL name="sus-frontend"
LABEL version=${VERSION}
LABEL maintainer="majesnix <majesnix@majesnix.org>"

COPY --from=builder /app/dist /usr/share/nginx/html
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx/templates /etc/nginx/templates
COPY nginx/entrypoint /docker-entrypoint.d

# Where nginx reaches the API to redirect short links. Defaults to the public
# API address; override it at runtime to use an internal one.
ARG VITE_API
ENV API_URL=${VITE_API}
# Only these two are filled in, so nginx's own $variables stay untouched.
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
ENV NGINX_ENVSUBST_FILTER=^(API_URL|NGINX_LOCAL_RESOLVERS)$

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
