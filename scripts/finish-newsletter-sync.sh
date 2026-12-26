#!/usr/bin/env bash
# Notion 電子報同步的提交與開 PR。
# 只推 sync/newsletters 分支並開／更新 PR 給 bombom 審核：
# 不推 main、不啟用 auto-merge、不 force-push，也不動 data/official-release.json。
#
# 已有開啟中的同步 PR：把同步結果接到該分支上（必要時 merge origin/main），一般 push 即可更新。
# 沒有開啟中的 PR：從目前 main 開 sync/newsletters；若遠端已有同名舊分支（上次 PR 已關閉），
# 改用 sync/newsletters-<run id>，不動舊分支。
set -euo pipefail

: "${GITHUB_RUN_ID:?}"
: "${GITHUB_REPOSITORY:?}"
: "${RUNNER_TEMP:?}"

report="${RUNNER_TEMP}/newsletter-sync-report.json"
branch="sync/newsletters"
outputs=(data/newsletters.ts app/fonts/brand)

if [ -n "$(git status --porcelain -- data/official-release.json)" ]; then
  echo "::error::同步不應改動 data/official-release.json，停止。"
  exit 1
fi

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

remote_exists() {
  git ls-remote --exit-code origin "refs/heads/$1" >/dev/null 2>&1
}

open_pr="$(gh pr list --base main --head "$branch" --state open --json url --jq '.[0].url // ""')"

if [ -n "$open_pr" ]; then
  # 同步結果是以 main 算出來的；暫存後切到同步分支，併入最新 main，再放回結果。
  # 字型可能多出新的一段：先 add，stash 才帶得走還沒追蹤的檔。
  git add "${outputs[@]}"
  git stash push -- "${outputs[@]}"
  git fetch origin "$branch" main
  git checkout -B "$branch" "origin/${branch}"
  if ! git merge --no-edit origin/main; then
    git merge --abort || true
    echo "::error::同步分支與 main 合併衝突，請手動處理 ${open_pr}"
    exit 1
  fi
  # 整個換掉，不留下上一次同步多切的段。
  git rm -r --quiet -- "${outputs[@]}"
  git checkout "stash@{0}" -- "${outputs[@]}"
  git stash drop
else
  if remote_exists "$branch"; then
    branch="sync/newsletters-${GITHUB_RUN_ID}"
  fi
  git checkout -B "$branch"
fi

git add "${outputs[@]}"

if [ -n "$(git diff --name-only)" ] || [ -n "$(git ls-files --others --exclude-standard)" ]; then
  echo "::error::newsletter sync 產生了未預期的檔案；請更新 finish-newsletter-sync.sh 的 git add。"
  git status --porcelain
  exit 1
fi

if git diff --staged --quiet; then
  echo "同步分支已是相同內容，不重複提交。"
  exit 0
fi

slug_list="新期"
if [ -f "$report" ]; then
  slug_list="$(jq -r '[.added[]?.slug] | if length == 0 then "新期" else join("、") end' "$report")"
fi
commit_title="sync: Notion 電子報 ${slug_list}"
git commit -m "$commit_title"

git push -u origin "HEAD:${branch}"

checks="fonts=${FONTS:-unknown} lint=${LINT:-unknown} typecheck=${TYPECHECK:-unknown} test=${TEST:-unknown}"
body="$(printf '%s\n' \
  "Notion「電子報稿件」同步（只新增已審／已發、不含【待補 佔位字的期數）。" \
  "" \
  "- 只更新 \`data/newsletters.ts\` 與字型子集；正式站仍由 \`data/official-release.json\` 核准後才顯示。" \
  "- 不會自動合併，請 bombom 審核。" \
  "" \
  "checks：${checks}" \
  "" \
  "Run：https://github.com/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}")"

pr="$(gh pr list --base main --head "$branch" --state open --json url --jq '.[0].url // ""')"
if [ -z "$pr" ]; then
  pr="$(gh pr create --base main --head "$branch" --title "$commit_title" --body "$body")"
fi
echo "PR ${pr}"
if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  printf '%s\n' "## Notion 電子報同步" "- ${commit_title}" "- ${pr}" >>"$GITHUB_STEP_SUMMARY"
fi
