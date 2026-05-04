#!/bin/bash
cd /home/z/my-project
while true; do
  echo "[$(date)] Starting server..."
  bun .next/standalone/server.js >> /home/z/my-project/dev.log 2>&1
  echo "[$(date)] Server died, restarting in 2s..."
  sleep 2
done
