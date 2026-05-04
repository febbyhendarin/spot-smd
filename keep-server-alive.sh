#!/bin/bash
# Keep-alive wrapper for SPOT dev server
# Prevents sandbox from killing the process by keeping shell active

cd /home/z/my-project

while true; do
  if ! ss -tlnp | grep -q ":3000 "; then
    echo "[$(date)] Server not running, starting..."
    bun .next/standalone/server.js >> /home/z/my-project/dev.log 2>&1 &
    sleep 3
    if ss -tlnp | grep -q ":3000 "; then
      echo "[$(date)] Server started successfully"
    else
      echo "[$(date)] Failed to start server"
    fi
  fi
  sleep 5
done
