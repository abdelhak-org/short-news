#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
units="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
mkdir -p "$units"
node_path="$(node -p process.execPath)"
cat > "$units/short-news-import.service" <<UNIT
[Unit]
Description=Import approved Short News feeds

[Service]
Type=oneshot
WorkingDirectory=$PWD
ExecStart="$node_path" apps/api/src/news/run.ts --scheduled
TimeoutStartSec=14min
NoNewPrivileges=true
UNIT
install -m 644 ops/short-news-import.timer "$units/short-news-import.timer"
systemctl --user daemon-reload
systemctl --user enable --now short-news-import.timer
systemctl --user is-active short-news-import.timer
systemctl --user list-timers short-news-import.timer
