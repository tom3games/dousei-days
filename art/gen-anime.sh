#!/bin/zsh
# アニメ調を1枚生成。gen-anime.sh <名前>。f_* と m_* は f / m を参照に渡す
k=$1; P="$(cd "$(dirname "$0")" && pwd)"; cd "$P/../../_art_raw/dousei-days"; mkdir -p anime logs; [[ -s anime/$k.png ]] && { echo "$k skip"; exit 0; }
ref=""; [[ $k == f_* || $k == m_* ]] && ref="anime/${k%%_*}.png"
python3 ~/.claude/skills/3d-homepage/scripts/codex_imagegen.py anime/$k.png "$P/prompts-anime/$k.md" ${ref:+$ref} --quality high --size 1024x1536 > logs/a_$k.log 2>&1; echo "$k done $?"
