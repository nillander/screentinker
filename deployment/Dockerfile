FROM ghcr.io/screentinker/screentinker:3.2.1
COPY public-url.mjs patch-public-url.cjs /tmp/screentinker-deployment/
RUN node /tmp/screentinker-deployment/patch-public-url.cjs && rm -r /tmp/screentinker-deployment
