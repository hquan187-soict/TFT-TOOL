#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${CHECKPOINT_KEY:?Missing CHECKPOINT_KEY}"
dir=$2
files=(matches_raw.jsonl skipped_match_ids.txt player_tiers.json)
gpg_args=(--batch --yes --pinentry-mode loopback --no-symkey-cache --passphrase-fd 3)
case "$1" in
  save)
    test -s "$dir/matches_raw.jsonl" || exit 0
    present=()
    for file in "${files[@]}"; do
      if [[ -f "$dir/$file" ]]; then present+=("$file"); fi
    done
    tar -C "$dir" -cf - "${present[@]}" |
      gpg "${gpg_args[@]}" --symmetric --cipher-algo AES256 -o checkpoint.tmp 3<<<"$CHECKPOINT_KEY"
    mv checkpoint.tmp checkpoint.gpg
    ;;
  restore)
    # Verify the entire encrypted archive before extracting any player data.
    archive=$(mktemp)
    trap 'rm -f "$archive"' EXIT
    gpg "${gpg_args[@]}" --decrypt -o "$archive" checkpoint.gpg 3<<<"$CHECKPOINT_KEY"
    mkdir -p "$dir"
    tar -xf "$archive" -C "$dir"
    test -s "$dir/matches_raw.jsonl"
    ;;
  *) exit 2 ;;
esac
