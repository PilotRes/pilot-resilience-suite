#!/bin/sh
# Writes config.js for a TEST copy of the hub from environment variables. Never commit the result.
set -eu
case "${CLERK_PUBLISHABLE_KEY:-}" in pk_test_*) ;; *) echo "CLERK_PUBLISHABLE_KEY must start with pk_test_" >&2; exit 1;; esac
node -e '
const list=(process.env.RETURN_TO||"").split(",").map(s=>s.trim().replace(/\/$/,"")).filter(Boolean);
for(const u of list)if(new URL(u).origin!==u)throw new Error("RETURN_TO needs plain addresses: "+u);
// https://pilot-resilience-<module>-teste.onrender.com becomes the address of the card of that module.
const modules={};for(const u of list){const m=/pilot-resilience-([a-z]+)/.exec(new URL(u).hostname);if(m)modules[m[1]]=u}
require("fs").writeFileSync("config.js","window.PR_CONFIG="+JSON.stringify({clerkPublishableKey:process.env.CLERK_PUBLISHABLE_KEY.trim(),returnTo:list,modules})+";\n")'
