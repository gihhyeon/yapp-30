#!/usr/bin/env python3
"""AI_HISTORY_*.md 의 표에 한 줄을 추가합니다.

사용법:
  python3 append_row.py --file docs/AI_HISTORY_backend.md --table log --json '{...}'
  python3 append_row.py --file docs/AI_HISTORY_backend.md --table rejected --json '{...}'

--table log      : "## 기록" 표. 키: time, owner, stage, tool, purpose, prompt, result, human, evidence
--table rejected : "## 버린 제안 / 실패 기록" 표. 키: time, suggestion, reason

- '#'는 표의 마지막 번호 + 1 로 자동으로 매깁니다.
- time 을 비우면 지금 한국 시각(MM/DD HH:MM)을 넣습니다.
- 셀 안의 '|'는 '\\|'로, 줄바꿈은 공백으로 바꿉니다.
- 예시용 빈 줄("(예)"로 시작하는 목적, 또는 칸이 모두 빈 줄)은 첫 기록을 넣을 때 지웁니다.
- 추가한 줄을 표준출력으로 보여줍니다.
"""
import argparse, json, re, sys
from datetime import datetime, timedelta, timezone

KST = timezone(timedelta(hours=9))
SECTIONS = {"log": "## 기록", "rejected": "## 버린 제안 / 실패 기록"}
COLUMNS = {
    "log": ["time", "owner", "stage", "tool", "purpose", "prompt", "result", "human", "evidence"],
    "rejected": ["time", "suggestion", "reason"],
}
REQUIRED = {"log": ["purpose", "result", "human"], "rejected": ["suggestion", "reason"]}


def cell(v):
    return str(v or "").replace("\r", " ").replace("\n", " ").replace("|", "\\|").strip()


def split_row(line):
    parts = re.split(r"(?<!\\)\|", line.strip())
    return [p.strip() for p in parts[1:-1]]


def is_placeholder(cells):
    body = cells[1:]  # '#' 제외
    if all(c == "" for c in body):
        return True
    return any(c.startswith("(예)") for c in body)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", required=True)
    ap.add_argument("--table", choices=SECTIONS, required=True)
    ap.add_argument("--json", required=True)
    a = ap.parse_args()

    data = json.loads(a.json)
    missing = [k for k in REQUIRED[a.table] if not str(data.get(k, "")).strip()]
    if missing:
        sys.exit(f"비어 있으면 안 되는 칸: {', '.join(missing)}")
    if not str(data.get("time", "")).strip():
        data["time"] = datetime.now(KST).strftime("%m/%d %H:%M")

    lines = open(a.file, encoding="utf-8").read().split("\n")
    try:
        start = next(i for i, l in enumerate(lines) if l.strip() == SECTIONS[a.table])
    except StopIteration:
        sys.exit(f"'{SECTIONS[a.table]}' 섹션을 찾지 못했습니다: {a.file}")

    # 섹션 안의 첫 표 찾기
    i = start + 1
    while i < len(lines) and not lines[i].lstrip().startswith("|"):
        if lines[i].startswith("## "):
            sys.exit("섹션 안에서 표를 찾지 못했습니다")
        i += 1
    header, sep = i, i + 1
    j = sep + 1
    rows = []
    while j < len(lines) and lines[j].lstrip().startswith("|"):
        rows.append(j)
        j += 1

    keep, last_no = [], -1
    for r in rows:
        cells = split_row(lines[r])
        if is_placeholder(cells):
            continue
        keep.append(lines[r])
        if cells and cells[0].isdigit():
            last_no = max(last_no, int(cells[0]))

    no = last_no + 1 if last_no >= 0 else 1
    new = "| " + " | ".join([str(no)] + [cell(data.get(k)) for k in COLUMNS[a.table]]) + " |"
    lines[sep + 1 : j] = keep + [new]
    open(a.file, "w", encoding="utf-8").write("\n".join(lines))
    print(new)


if __name__ == "__main__":
    main()
