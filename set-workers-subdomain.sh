#!/usr/bin/env bash
# Renames your Cloudflare account's workers.dev subdomain (the part that shows your name).
# Usage:  CF_ACCOUNT_ID=xxxx CF_API_TOKEN=xxxx ./set-workers-subdomain.sh new-neutral-name
#
# CF_ACCOUNT_ID : Cloudflare dashboard -> Workers & Pages -> Account details
# CF_API_TOKEN  : My Profile -> API Tokens -> Create Token, permission "Workers Scripts: Edit" (account level)
set -euo pipefail
NEW="${1:?Give the new subdomain, e.g. ./set-workers-subdomain.sh tvc-training}"
: "${CF_ACCOUNT_ID:?Set CF_ACCOUNT_ID}"; : "${CF_API_TOKEN:?Set CF_API_TOKEN}"

echo "This changes every *.workers.dev address on the account. Old addresses stop working right away."
read -r -p "Rename to '$NEW'? (yes/no) " ok; [ "$ok" = "yes" ] || exit 1

curl -sS -X PUT "https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT_ID/workers/subdomain" \
  -H "Authorization: Bearer $CF_API_TOKEN" -H "Content-Type: application/json" \
  -d "{\"subdomain\":\"$NEW\"}"
echo
echo "Next: set COURSE_DOMAIN on the portal to:  $NEW.workers.dev   (then redeploy)"
echo "Also update: Google OAuth 'Authorized JavaScript origins', and any saved links."
