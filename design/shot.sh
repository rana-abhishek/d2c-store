#!/bin/bash
# usage: shot.sh page.html out.png width height
CH=$(find ~/.cache/ms-playwright/chromium_headless_shell-1260 -type f -perm -u+x -name '*headless*shell' | head -1)
timeout 40 "$CH" --no-sandbox --hide-scrollbars --screenshot="$2" --window-size="$3,$4" --virtual-time-budget=6000 "file://$(realpath "$1")" 2>&1 | grep -i written
