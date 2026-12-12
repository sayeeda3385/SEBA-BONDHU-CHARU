#!/usr/bin/env bash
set -euo pipefail
EXPECTED_BRANCH="preview/verified-foundation"
REMOTE="origin"
current_branch="$(git branch --show-current)"
if [[ "$current_branch" != "$EXPECTED_BRANCH" ]]; then echo "Refusing push from $current_branch"; exit 1; fi
if [[ -z "$(git status --porcelain)" ]]; then echo "No changes."; exit 0; fi
if [[ -z "$(git diff --cached --name-only)" ]]; then echo "Stage only reviewed files first."; exit 1; fi
git diff --cached --stat
read -r -p "Commit and push staged files to Preview? [y/N] " answer
[[ "$answer" == "y" || "$answer" == "Y" ]] || exit 0
read -r -p "Commit message: " message
[[ -n "\${message// /}" ]] || { echo "Commit message required."; exit 1; }
git fetch "$REMOTE" "$EXPECTED_BRANCH"
git rebase "$REMOTE/$EXPECTED_BRANCH"
git commit -m "$message"
git push "$REMOTE" "HEAD:$EXPECTED_BRANCH"
