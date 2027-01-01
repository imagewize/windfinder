#!/usr/bin/env python3
"""Checks `theme_rules.py --audit` on a good and a broken theme. No model, no WordPress: runs in CI.

  python3 evals/theme-rules/test.py

bad/ has one of every fault, and every one must be reported on its line. good/ has the lookalikes (a hex in a
comment, in a var() fallback or in an image, an id of a plugin's block, PHP in block attributes) and must be clean.
"""
import os, re, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(HERE, "..", "..", "skills", "theme-rules", "scripts", "theme_rules.py")
FAULTS = """theme.json:5 reserved-slug
theme.json:7 reserved-slug
theme.json:11 reserved-slug
theme.json:15 raw-color
theme.json:16 raw-font-size
styles/dark.json:1 invalid-json
style.css:3 raw-color
style.css:4 raw-font-size
templates/index.html:1 unnamed-group
templates/index.html:2 raw-color
templates/index.html:2 anchor-id
templates/index.html:6 raw-font-size
templates/index.html:6 anchor-id
patterns/hero.php:7 unnamed-group
patterns/hero.php:8 anchor-id
blocks/quote/block.json:1 block-in-theme
blocks/quote/index.js:1 block-in-theme
inc/blocks.php:2 block-in-theme""".split("\n")
REVIEWS = ["style.css:5 raw-color", "style.css:6 raw-color", "style.css:8 raw-font-size"]
failed = 0


def audit(theme, *args):
    r = subprocess.run([sys.executable, SCRIPT, theme, "--audit", "--strict", "--all"] + list(args),
                       capture_output=True, text=True)
    found = {"FAULT": [], "review": []}
    for m in re.finditer(r"^(FAULT|review) +(\S+)  ([a-z-]+):", r.stdout, re.M):
        found[m.group(1)].append("%s %s" % (m.group(2), m.group(3)))
    return r, sorted(found["FAULT"]), sorted(found["review"])


def check(label, got, want):
    global failed
    ok = got == want
    failed += not ok
    print("%s  %s" % ("PASS" if ok else "FAIL", label))
    if not ok:
        print("      got  %s\n      want %s" % (got, want))


r, faults, reviews = audit(os.path.join(HERE, "good"))
check("good theme: nothing reported, exit 0", (faults, reviews, r.returncode), ([], [], 0))
r, faults, reviews = audit(os.path.join(HERE, "bad"))
check("bad theme: every fault on its line, exit 1", (faults, r.returncode), (sorted(FAULTS), 1))
check("bad theme: values to review", reviews, sorted(REVIEWS))

with tempfile.TemporaryDirectory() as tmp:
    theme = os.path.join(tmp, "bad")
    shutil.copytree(os.path.join(HERE, "bad"), theme)

    def git(*args):
        subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@example.com"] + list(args), cwd=theme, check=True,
                       capture_output=True)
    git("init", "-q")
    git("add", "-A")
    git("commit", "-qm", "old faults")
    r, faults, _ = audit(theme, "--changed")
    check("--changed: old faults do not count, exit 0", (faults, r.returncode), ([], 0))
    with open(os.path.join(theme, "style.css"), "a", encoding="utf-8") as f:
        f.write(".new { color: #a23e12; }\n")
    with open(os.path.join(theme, "templates", "page.html"), "w", encoding="utf-8") as f:
        f.write('<!-- wp:group -->\n<div class="wp-block-group"></div>\n<!-- /wp:group -->\n')
    r, faults, _ = audit(theme, "--changed")
    check("--changed: a new line and a new file count, exit 1", (faults, r.returncode),
          (["style.css:9 raw-color", "templates/page.html:1 unnamed-group"], 1))
    with open(os.path.join(theme, "theme.json"), "w", encoding="utf-8") as f:
        f.write('{ "version": 3, }')
    r, _, _ = audit(theme)
    check("theme.json that does not parse: a message, no traceback", (r.returncode, "Traceback" in r.stderr, "theme.json" in r.stderr),
          (1, False, True))

print("\n%d check(s) failed" % failed)
sys.exit(1 if failed else 0)
