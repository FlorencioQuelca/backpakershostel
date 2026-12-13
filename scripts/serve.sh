#!/usr/bin/env bash
# Abre la web en tu computadora: http://localhost:8080  (Ctrl+C para detener)
cd "$(dirname "$0")/../public" && echo "Web local en http://localhost:${1:-8080}" && python3 -m http.server "${1:-8080}"
