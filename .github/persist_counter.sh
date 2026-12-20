#!/usr/bin/env bash
set -e
if [ -f state/comment_counter.json ]; then
  git config user.name "github-actions[bot]"
  git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
  git add state/comment_counter.json
  if ! git diff --cached --quiet; then
    git commit -m "chore: update comment counter [skip ci]"
    git pull --rebase origin main || true
    git push origin main || true
  fi
fi
