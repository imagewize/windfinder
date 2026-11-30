#!/usr/bin/env python3
"""Generate Claude Code subagents from the Vibe agent profiles.

Reads every base profile in agents/<name>.toml (not the generated *-subagent.toml
copies) and writes claude-code/agents/<name>.md: YAML front matter (name,
description) plus the profile's instructions, with Vibe-only wording swapped for
the Claude Code equivalent and a short preamble for the rest.

Per-agent fixes live in scripts/claude-overrides/<name>.toml: [[paragraph]]
entries replace a whole paragraph found by its opening words, [[swap]] entries
replace exact text. Unlike the global swaps, every override must match, or the
build fails. The generic preamble is added only when Vibe wording is left after
all swaps, so a fully adapted agent reads as plain Claude Code instructions.

The TOML files stay the source. Re-run after changing a profile:

    python3 scripts/build-claude-agents.py          # write
    python3 scripts/build-claude-agents.py --check  # exit 1 if any file is stale
"""

import json
import re
import sys
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "agents"
OUT = ROOT / "claude-code" / "agents"
OVERRIDES = ROOT / "scripts" / "claude-overrides"

# Wording that still means "this text was written for Vibe". `.vibe/<file>`
# project paths (fallback rule files) are fine and not matched.
LEFTOVER = re.compile(r"\bVibe\b|read_file|write_file|search_replace|\btodo\b|~/\.vibe/config")

# Exact-string swaps, applied in order. Keep them literal: a swap that does not
# match is reported, so a reworded profile cannot silently keep Vibe wording.
SWAPS = [
    (", running with Mistral Vibe", ", running in Claude Code"),
    (" with Mistral Vibe", " in Claude Code"),
    (
        "Load skills on demand with the `skill` tool by name",
        "Load skills on demand with the Skill tool by name, prefixed `windfinder:` "
        "(for example `windfinder:code-review`)",
    ),
    (
        "tell the user to run `vibe --agent seo-publish-reviewer` on it",
        "tell the user to run the `windfinder:seo-publish-reviewer` agent on it",
    ),
    ("with `write_file` and pass", "with the Write tool and pass"),
    ("with `read_file`/`grep`", "with the Read and Grep tools"),
]

PREAMBLE = (
    "Running in Claude Code: this profile was written for Mistral Vibe and is "
    "generated from `agents/{name}.toml` in Windfinder. Where it mentions Vibe-only "
    "tools or settings, use the Claude Code equivalent: `read_file`/`write_file`/"
    "`search_replace` are the Read, Write and Edit tools; the todo list is the task "
    "list; `~/.vibe/config.toml` path grants and Vibe's command allowlist are "
    "permissions in `.claude/settings.json`; `/model` is the same command. "
    "`<toolbox>` and `/ABS/SKILL/DIR` mean the plugin folder: two levels above the "
    "base directory Claude Code shows when a skill loads (`<toolbox>/skills/<name>`)."
)


def yaml_str(value: str) -> str:
    # JSON strings are valid YAML double-quoted scalars.
    return json.dumps(value, ensure_ascii=False)


def apply_overrides(name: str, body: str) -> str:
    path = OVERRIDES / f"{name}.toml"
    if not path.exists():
        return body
    spec = tomllib.loads(path.read_text(encoding="utf-8"))
    paragraphs = body.split("\n\n")
    for entry in spec.get("paragraph", []):
        hits = [i for i, p in enumerate(paragraphs) if p.startswith(entry["prefix"])]
        if len(hits) != 1:
            raise SystemExit(f"{path.name}: paragraph prefix {entry['prefix']!r} matched {len(hits)} paragraphs, want 1")
        paragraphs[hits[0]] = entry["text"].strip()
    body = "\n\n".join(paragraphs)
    for entry in spec.get("swap", []):
        if body.count(entry["old"]) != 1:
            raise SystemExit(f"{path.name}: swap matched {body.count(entry['old'])} times, want 1: {entry['old'][:70]!r}")
        body = body.replace(entry["old"], entry["new"])
    return body


def render(path: Path) -> tuple[str, list[str]]:
    data = tomllib.loads(path.read_text(encoding="utf-8"))
    name = path.stem
    body = data["instructions"].strip()
    applied = []
    for old, new in SWAPS:
        if old in body:
            body = body.replace(old, new)
            applied.append(old)
    body = apply_overrides(name, body)
    preamble = PREAMBLE.format(name=name) + "\n\n" if LEFTOVER.search(body) else ""
    header = (
        "---\n"
        f"name: {name}\n"
        f"description: {yaml_str(data['description'])}\n"
        "---\n\n"
        f"<!-- Generated from agents/{name}.toml by scripts/build-claude-agents.py; "
        "do not edit by hand. -->\n\n"
    )
    return header + preamble + body + "\n", applied


def main() -> int:
    check = "--check" in sys.argv[1:]
    sources = sorted(p for p in SRC.glob("*.toml") if not p.stem.endswith("-subagent"))
    if not sources:
        print(f"no profiles in {SRC}", file=sys.stderr)
        return 1
    OUT.mkdir(parents=True, exist_ok=True)
    used = set()
    stale = []
    for src in sources:
        text, applied = render(src)
        used.update(applied)
        dest = OUT / f"{src.stem}.md"
        if check:
            if not dest.exists() or dest.read_text(encoding="utf-8") != text:
                stale.append(dest.relative_to(ROOT))
        else:
            dest.write_text(text, encoding="utf-8")
    expected = {f"{p.stem}.md" for p in sources}
    orphans = [p for p in OUT.glob("*.md") if p.name not in expected]
    unused = [old for old, _ in SWAPS if old not in used]
    for old in unused:
        print(f"warning: swap never matched: {old!r}", file=sys.stderr)
    if check:
        for p in stale:
            print(f"stale: {p}", file=sys.stderr)
        for p in orphans:
            print(f"orphan (no matching profile): {p.relative_to(ROOT)}", file=sys.stderr)
        return 1 if stale or orphans else 0
    for p in orphans:
        p.unlink()
        print(f"removed orphan {p.relative_to(ROOT)}")
    print(f"wrote {len(sources)} agents to {OUT.relative_to(ROOT)}/")
    return 0


if __name__ == "__main__":
    sys.exit(main())
