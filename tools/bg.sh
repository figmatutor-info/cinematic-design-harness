#!/bin/bash
# Run a resumable job in the background with a pid file:  tools/bg.sh <name> <command> [args...]
# Stop it:  tools/bg.sh --kill <name>.   Log: .jobs/<name>.out.   Never `pkill -f` a pattern that matches your own shell.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; J="$ROOT/.jobs"; mkdir -p "$J"
if [ "$1" = "--kill" ]; then [ -f "$J/$2.pid" ] && kill -- -"$(cat "$J/$2.pid")" 2>/dev/null; rm -f "$J/$2.pid"; exit 0; fi
n=$1; shift; cmd=$(printf '%q ' "$@")
setsid bash -c "echo \$\$ > '$J/$n.pid'; cd '$ROOT'; $cmd; rm -f '$J/$n.pid'" > "$J/$n.out" 2>&1 < /dev/null &
