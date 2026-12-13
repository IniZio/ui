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
  "@iniz""io/ui"
  "iniz""io-ui"
  "INIZ""IO_UI"
  "github.com/[^ ]*/arti""facts"
)
exact_case=("h""r" "a""a")

join() { local IFS='|'; echo "$*"; }

hits=$(
  git grep -n -I -i -P "(?<![A-Za-z0-9])($(join "${any_case[@]}"))(?![A-Za-z0-9])" || true
  git grep -n -I -P "(?<![A-Za-z0-9<\/])($(join "${exact_case[@]}"))(?![A-Za-z0-9])" || true
)

if [ -n "$hits" ]; then
  echo "$hits"
  exit 1
fi
