#!/bin/bash
# Double-click to play. Serves this folder to this Mac only, then opens Chrome.
cd "$(dirname "$0")" || exit 1
PORT=4747
URL="http://localhost:$PORT/"
open_app() { open -a "Google Chrome" "$URL" 2>/dev/null || open "$URL"; }
if curl -s "$URL" | grep -q "Wubwood"; then open_app; exit 0; fi
if ! /usr/bin/python3 -c 'pass' 2>/dev/null; then
  echo "Python isn't set up on this Mac, so opening the file directly instead."
  open -a "Google Chrome" index.html; exit 0
fi
echo "Wubwood is running. Keep this window open while you play. Close it to quit."
( sleep 1; open_app ) &
exec /usr/bin/python3 serve.py
