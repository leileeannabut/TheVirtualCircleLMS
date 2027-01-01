#!/bin/sh
# tailwind.css: the Tailwind classes this site uses, ready made. (Before, every page fetched Tailwind itself from another site and built
# these styles in the visitor's browser, which held the page up on a phone.) After using a Tailwind class the site did not use before:
#   sh scripts/build-tailwind.sh            makes tailwind.css again (needs npx)
#   sh scripts/build-tailwind.sh --check    says if tailwind.css is out of date (GitHub runs this)
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d); OUT=tailwind.css; [ "$1" = "--check" ] && OUT="$T/out.css"
printf '@tailwind base;@tailwind components;@tailwind utilities;' > "$T/in.css"
${TAILWIND:-npx --yes tailwindcss@3.4.17} -i "$T/in.css" -o "$OUT" --minify --content "./index.html,./programs.html,./core.html,./trainee-login.html,./admin-login.html,./registration.html,./*.js,./functions/_control-room.js,./functions/access-control.js" 2> "$T/log" || { cat "$T/log"; exit 1; }
if [ "$1" = "--check" ]; then cmp -s "$OUT" tailwind.css && echo "tailwind.css is up to date" || { echo "tailwind.css is out of date: run sh scripts/build-tailwind.sh"; exit 1; }; fi
