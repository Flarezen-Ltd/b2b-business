#!/usr/bin/env bash
# Runs on the server (the CD pipeline pipes it over SSH): deploy.sh <image> <name> <port>
# Settings are read from ~/<name>.env there; see .env.example.
set -euo pipefail

image=$1
name=$2
port=$3
env_file="$HOME/$name.env"

[ -f "$env_file" ] || { echo "Missing $env_file on the server" >&2; exit 1; }

start() {
  docker rm -f "$name" >/dev/null 2>&1 || true
  docker run -d --name "$name" --restart unless-stopped \
    --env-file "$env_file" -p "127.0.0.1:$port:3000" "$1" >/dev/null
}

healthy() {
  for _ in $(seq 1 30); do
    docker exec "$name" wget -qO- http://127.0.0.1:3000/robots.txt >/dev/null 2>&1 && return 0
    sleep 2
  done
  return 1
}

docker pull "$image"
previous=$(docker inspect --format '{{.Image}}' "$name" 2>/dev/null || true)
start "$image"

if healthy; then
  echo "Deployed $image as $name on port $port"
  exit 0
fi

echo "The new container did not become healthy:" >&2
docker logs --tail 50 "$name" >&2 || true
if [ -n "$previous" ]; then
  echo "Rolling back to the previous image" >&2
  start "$previous"
fi
exit 1
