#!/usr/bin/env bash
set -euo pipefail
: "${SSH_HOST:?}" "${SSH_USER:?}" "${SSH_KNOWN_HOSTS:?}" "${SSHPASS:?}" "${GITHUB_SHA:?}" "${GITHUB_RUN_ID:?}" "${GITHUB_RUN_ATTEMPT:?}"
umask 077
work=$(mktemp -d)
trap 'rm -r -- "$work"' EXIT
printf '%s\n' "$SSH_KNOWN_HOSTS" > "$work/known"
id="release-$GITHUB_SHA-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
[[ "$id" =~ ^release-[0-9a-f]{40}-[0-9]+-[0-9]+$ ]]
cat > "$work/ask" <<'ASK'
#!/bin/sh
printf '%s\n' "$SSHPASS"
ASK
chmod 700 "$work/ask"
export SSH_ASKPASS="$work/ask" SSH_ASKPASS_REQUIRE=force DISPLAY=:0
transfer(){
 sftp -q -oBatchMode=no -b - -oPreferredAuthentications=password -oNumberOfPasswordPrompts=1 \
  -oUserKnownHostsFile="$work/known" -oStrictHostKeyChecking=yes -oConnectTimeout=20 "$SSH_USER@$SSH_HOST"
}
# Never queue an unattended release while the managed process is offline.
transfer <<SFTP
get sites/node.usinesportsclub.ch/.deploy/state.json $work/state.json
SFTP
previous=$(jq -er '.current' "$work/state.json")
[[ "$previous" =~ ^release-[0-9a-f]{40}-[0-9]+-[0-9]+$ ]]
echo "SFTP vérifié pour $previous"
live=$(curl -fsS --max-time 15 -o /dev/null -D - https://www.usinesportsclub.ch/fr/contact/ | tr -d '\r' | awk 'tolower($1)=="x-usine-release:"{print $2}' || true)
if [[ "${1:-}" == "--check" ]]; then
 if [[ "$live" != "$previous" ]];then
  echo "::warning::Le superviseur attendu ne répond pas encore. Vérifier le démarrage dans le Manager."
 fi
 exit 0
fi
if [[ -n "${ROLLBACK_ID:-}" ]];then
 [[ "$previous" == "$ROLLBACK_ID" ]]
elif [[ "$live" != "$previous" ]];then
 echo "La version servie diffère de la version attendue. Aucun transfert." >&2
 exit 1
fi
send_ticket(){
 transfer <<SFTP
cd sites/node.usinesportsclub.ch/.deploy
put $work/request.json $id.tmp
rename $id.tmp request.json
SFTP
}

wait_result(){
 for delay in 6 12 20 30 45;do
  sleep "$delay"
  if transfer <<SFTP
get sites/node.usinesportsclub.ch/.deploy/result.json $work/result.json
SFTP
  then
   if [[ $(jq -r '.ticket' "$work/result.json") == "$ticket" ]];then
    if ! jq -e '.ok == true' "$work/result.json" >/dev/null;then
     echo "Publication refusée. Étape $(jq -r '.reason' "$work/result.json")" >&2
     return 1
    fi
    current=$(jq -r '.current' "$work/result.json")
    [[ "$current" =~ ^release-[0-9a-f]{40}-[0-9]+-[0-9]+$ ]] || return 1
    return 0
   fi
  fi
 done
 echo "Aucun accusé du superviseur." >&2
 return 1
}
verify(){
 for delay in 1 6 12; do
  sleep "$delay"
  if node scripts/verify-production.mjs "$current";then return 0; fi
 done
 return 1
}
rollback(){
 [[ "$1" =~ ^release-[0-9a-f]{40}-[0-9]+-[0-9]+$ ]] || return 1
 ticket="$id-rollback"
 printf '{"ticket":"%s","rollback":"%s"}' "$ticket" "$1" > "$work/request.json"
 send_ticket
 wait_result
 [[ "$current" != "$1" ]]
 verify
 echo "Restauration confirmée $current"
}
if [[ -n "${ROLLBACK_ID:-}" ]]; then
 rollback "$ROLLBACK_ID"
 exit 0
fi
ticket="$id"
sha=$(sha256sum "$1" |cut -d' ' -f1)
printf '{"ticket":"%s","id":"%s","sha256":"%s"}' "$ticket" "$id" "$sha" > "$work/request.json"
transfer <<SFTP
cd sites/node.usinesportsclub.ch/.deploy
put $1 $id.tgz
put $work/request.json $id.tmp
rename $id.tmp request.json
SFTP
wait_result
[[ "$current" == "$id" ]]
if ! verify;then
 echo "Contrôles publics en échec. Restauration." >&2
 rollback "$id"
 exit 1
fi
