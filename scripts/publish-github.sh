#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO_NAME="${1:-EMSLargeScreen}"
GH_BIN="${GH_BIN:-gh}"

cd "$ROOT"

if ! command -v "$GH_BIN" >/dev/null 2>&1; then
  echo "未找到 gh，请先安装 GitHub CLI：https://cli.github.com/"
  exit 1
fi

if ! "$GH_BIN" auth status >/dev/null 2>&1; then
  echo "请在浏览器中完成 GitHub 登录..."
  "$GH_BIN" auth login -h github.com -p https -w
fi

if git remote get-url origin >/dev/null 2>&1; then
  echo "已有 remote origin，直接推送..."
  git push -u origin main
else
  echo "创建仓库 ${REPO_NAME} 并推送..."
  "$GH_BIN" repo create "$REPO_NAME" --public --source=. --remote=origin --push
fi

echo ""
echo "完成！仓库地址："
"$GH_BIN" repo view --web 2>/dev/null || git remote get-url origin
