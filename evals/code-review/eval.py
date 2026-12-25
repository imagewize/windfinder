#!/usr/bin/env python3
"""Set up and score the code-review eval.

    python3 evals/code-review/eval.py setup DIR      make a git repository with the change on a branch
    python3 evals/code-review/eval.py score REPORT   compare a saved review with expected.json

Scoring matches words, so read the lines it prints before you trust a result.
`score` exits 1 when a planted bug is missed or a decoy is reported.
"""

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SECTION = re.compile(
    r"^\W*(CRITICAL|IMPORTANT|ARCHITECTURE|OBSERVATIONS?|OVERALL|NOT CHECKED|FILES|CHECKLIST)\b", re.I
)
ITEM = re.compile(r"^(?:[-*•]|\d+[.)]|#{3,}|\*\*(?=\[?(?:CONFIRMED|PLAUSIBLE)))\s*")


def setup(target):
    repo = Path(target).resolve()
    origin = repo.with_name(repo.name + "-origin.git")
    for path in (repo, origin):
        if path.exists():
            sys.exit(f"{path} already exists; choose another folder")

    def git(*args):
        identity = ["-c", "user.name=Harbour", "-c", "user.email=dev@example.com", "-c", "commit.gpgsign=false"]
        subprocess.run(["git", "-C", str(repo), *identity, *args], check=True, stdout=subprocess.DEVNULL)

    shutil.copytree(HERE / "base", repo)
    subprocess.run(["git", "init", "-q", "-b", "main", str(repo)], check=True)
    git("add", "-A")
    git("commit", "-qm", "Harbour 1.4.0")
    subprocess.run(["git", "clone", "-q", "--bare", str(repo), str(origin)], check=True)
    git("remote", "add", "origin", str(origin))
    git("fetch", "-q", "origin")
    git("remote", "set-head", "origin", "main")
    git("checkout", "-q", "-b", "feature/opening-hours")
    # copyfile, not copy2: a kept timestamp can hide a same-size change from git.
    shutil.copytree(HERE / "change", repo, dirs_exist_ok=True, copy_function=shutil.copyfile)
    git("add", "-A")
    git("commit", "-qm", "Add opening hours")
    print(f"{repo} is ready, on branch feature/opening-hours")


def findings(text):
    """The items under CRITICAL and IMPORTANT, each joined to one line."""
    items, active = [], False
    for line in text.splitlines():
        if SECTION.match(line):
            active = bool(re.match(r"\W*(CRITICAL|IMPORTANT)", line, re.I))
        elif active and ITEM.match(line):
            items.append(line)
        elif active and items and line.strip():
            items[-1] += " " + line.strip()
    return items


def score(report):
    expected = json.loads((HERE / "expected.json").read_text(encoding="utf-8"))
    items = findings(Path(report).read_text(encoding="utf-8"))
    if not items:
        sys.exit("no findings under CRITICAL or IMPORTANT; is this the full report?")
    used = set()

    def hits(entry):
        found = [
            i for i, item in enumerate(items)
            if any(f in item for f in entry["files"]) and re.search(entry["says"], item, re.I)
        ]
        used.update(found)
        return found

    def show(numbers):
        for i in numbers:
            print(f"         {items[i][:150]}")

    found = flagged = 0
    print("Planted bugs")
    for bug in expected["bugs"]:
        got = hits(bug)
        found += bool(got)
        print(f"  {'found ' if got else 'MISSED'} {bug['id']}: {bug['what']}")
        show(got[:1])
    print("Decoys")
    for decoy in expected["decoys"]:
        got = hits(decoy)
        flagged += bool(got)
        print(f"  {'REPORTED' if got else 'left alone'} {decoy['id']}: {decoy['what']}")
        show(got)
    extra = [i for i in range(len(items)) if i not in used]
    print(f"Other findings, to judge by hand: {len(extra)}")
    show(extra)
    print(f"\n{found}/{len(expected['bugs'])} bugs found, {flagged}/{len(expected['decoys'])} decoys reported")
    return 0 if found == len(expected["bugs"]) and not flagged else 1


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] not in ("setup", "score"):
        sys.exit(__doc__)
    sys.exit({"setup": setup, "score": score}[sys.argv[1]](sys.argv[2]))
