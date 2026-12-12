#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

any_case=(
  "hand""book-review"
  "agentic""-artifacts"
  "form""x"
  "os-""design"
  "sky""makers"
  "our""sky"
  "@inizio/design""-system"
  "github.com/[^ ]*/arti""facts"
)
exact_case=("h""r" "a""a")

join() { local IFS='|'; echo "$*"; }

hits=$(
  git grep -n -I -i -w -E "$(join "${any_case[@]}")" || true
  git grep -n -I -P "(?<![</])\\b($(join "${exact_case[@]}"))\\b" || true
)

if [ -n "$hits" ]; then
  echo "$hits"
  exit 1
fi
