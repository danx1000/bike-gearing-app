#!/bin/bash
# Usage: bash run.sh conf1.py     (starts a local server that applies public/_headers, then runs one probe file)
cd "$(dirname "$0")"
if ! curl -s -o /dev/null http://127.0.0.1:8123/app/gearing/; then
  python3 serve_headers.py ../../public 8123 >/dev/null 2>&1 &
  sleep 1.5
fi
python3 "$@"
