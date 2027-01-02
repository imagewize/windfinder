#!/usr/bin/env python3
"""Check the repository for faults that break a skill or agent without an error.

- relative Markdown links and their #anchors resolve
- skill frontmatter parses and stays within the limits in AGENTS.md
- skills do not send the reader to a skill, slash command or shared doc that is not here
- `enabled_skills` names exist, and each agents/<name>-subagent.toml matches its base profile
- the README counts, docs/skills.md and the plugin version agree with the repository
- a skill whose files differ from origin/main has a higher metadata.version (run `git fetch` first)

Usage: python3 scripts/check-repo.py   (needs Python 3.11+ and PyYAML)
Exits 1 and prints one line per fault.
"""

import json
import os
import re
import subprocess
import sys
import tomllib
from pathlib import Path
from urllib.parse import unquote

import yaml

ROOT = Path(__file__).resolve().parent.parent
# Vendored brand specs, and templates whose links point into the project they are copied to.
SKIP_LINKS = ("skills/design-system-library/design-systems/", "skills/wp-project-setup/assets/")
# Skills a profile may enable although they ship in the companion repository imagewize/gleeman.
# Vibe ignores an enabled_skills name that is not installed.
COMPANION_SKILLS = {"landing-page"}
# Skills in the companion repository imagewize/warder that a skill here may name.
WARDER_SKILLS = {"incident", "observability-and-instrumentation", "pipeline-review"}
# Backticked names that look like one of our skills or slash commands but are something else.
NOT_SKILLS = {"wp-block-library", "wp-env", "wordpress-tests-lib"}
NOT_COMMANDS = {"model", "reload", "tmp"}
SUBAGENT_HEADER = (
    "# Spawnable copy of {n}.toml — generated; do not edit by hand. "
    "Regenerate after changing {n}.toml (see README.md in this directory).\n"
)

errors = []


def read(path):
    return path.read_text(encoding="utf-8")


def fail(path, message):
    errors.append(f"{path.relative_to(ROOT)}: {message}")


def without_fences(text):
    """Drop fenced code blocks; a fence closes on the same character, at least as long."""
    out, fence = [], None
    for line in text.splitlines():
        m = re.match(r"\s*(?:>\s*)*(`{3,}|~{3,})(.*)$", line)
        if fence:
            if m and m[1].startswith(fence) and not m[2].strip():
                fence = None
        elif m:
            fence = m[1]
        else:
            out.append(line)
    return "\n".join(out)


def anchors(path):
    """The heading ids GitHub gives a Markdown file, plus explicit HTML ids."""
    text = without_fences(read(path))
    ids = set(re.findall(r'<[^>]+\b(?:id|name)="([^"]+)"', text))
    seen = {}
    for heading in re.findall(r"^#{1,6}\s+(.+?)\s*#*$", text, re.M):
        heading = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", heading)
        slug = re.sub(r"[^\w\- ]", "", heading.lower()).replace(" ", "-")
        n = seen.get(slug, 0)
        seen[slug] = n + 1
        ids.add(f"{slug}-{n}" if n else slug)
    return ids


def check_links():
    files = subprocess.run(
        ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard", "*.md"],
        cwd=ROOT, capture_output=True, text=True, check=True,
    ).stdout.split("\0")
    for name in filter(None, files):
        path = ROOT / name
        if name.startswith(SKIP_LINKS) or not path.is_file():
            continue
        text = re.sub(r"(`+)(?!`).+?(?<!`)\1(?!`)", "``", without_fences(read(path)))
        targets = re.findall(r"\]\(\s*<?([^)\s>]+)", text)
        targets += re.findall(r'\b(?:src|srcset|href)="([^"\s]+)"', text)
        for target in sorted(set(targets)):
            if re.match(r"[a-zA-Z][a-zA-Z0-9+.-]*:|/", target):
                continue
            file, _, anchor = unquote(target).partition("#")
            dest = path.parent / file if file else path
            if not dest.exists():
                fail(path, f"broken link: {target}")
            elif anchor and dest.suffix == ".md" and anchor not in anchors(dest):
                fail(path, f"no such heading: {target}")


def check_skills():
    names = sorted(p.name for p in (ROOT / "skills").iterdir() if p.is_dir())
    listed = set(re.findall(r"\.\./skills/([a-z0-9-]+)/SKILL\.md", read(ROOT / "docs/skills.md")))
    for name in names:
        path = ROOT / "skills" / name / "SKILL.md"
        if not path.is_file():
            errors.append(f"skills/{name}: no SKILL.md")
            continue
        if name not in listed:
            fail(path, "not listed in docs/skills.md")
        m = re.match(r"---\n(.*?)\n---\n", read(path), re.S)
        try:
            meta = yaml.safe_load(m[1]) if m else None
        except yaml.YAMLError as e:
            fail(path, f"invalid YAML frontmatter: {str(e).splitlines()[0]}")
            continue
        if not isinstance(meta, dict):
            fail(path, "no frontmatter")
            continue
        if meta.get("name") != name or not re.fullmatch(r"[a-z0-9-]{1,64}", name):
            fail(path, f"name {meta.get('name')!r} must match the folder: a-z, 0-9, hyphens, at most 64")
        description = meta.get("description")
        if not isinstance(description, str) or not 0 < len(description) <= 1024:
            fail(path, "description must be text of 1 to 1024 characters")
        if not (meta.get("metadata") or {}).get("version"):
            fail(path, "no metadata.version")
    return names


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")


def skill_version(text):
    """metadata.version as a tuple of numbers, or None when it is missing or not like 1.2.3."""
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    try:
        version = yaml.safe_load(m[1])["metadata"]["version"]
    except (yaml.YAMLError, TypeError, KeyError):
        return None
    if not re.fullmatch(r"\d+(\.\d+)*", str(version)):
        return None
    return tuple(map(int, str(version).split(".")))


def check_skill_versions(skills):
    """Projects compare their copy of a skill by version, so every change needs a higher one."""
    base = git("merge-base", "HEAD", "origin/main").stdout.strip()
    if not base:
        message = "no common commit with origin/main, so skill versions were not compared"
        if os.environ.get("CI"):
            errors.append(message)
        else:
            print(f"note: {message}", file=sys.stderr)
        return
    changed = git("diff", "--name-only", "--no-renames", "-z", base, "--", "skills").stdout
    changed += git("ls-files", "-z", "--others", "--exclude-standard", "--", "skills").stdout
    folders = {name.split("/")[1] for name in changed.split("\0") if name}
    for name in sorted(folders & set(skills)):
        path = ROOT / "skills" / name / "SKILL.md"
        old = git("show", f"{base}:skills/{name}/SKILL.md")
        if old.returncode or not path.is_file():
            continue  # a new skill, or a fault check_skills already reports
        before, after = skill_version(old.stdout), skill_version(read(path))
        if before and (not after or after <= before):
            fail(path, f"skill changed since main; raise metadata.version above {'.'.join(map(str, before))}")


def check_references(skills):
    """An imported skill often names siblings from its source repository that were never imported."""
    agents = {p.stem for p in (ROOT / "agents").glob("*.toml")}
    known = set(skills) | agents | NOT_SKILLS
    for path in sorted((ROOT / "skills").rglob("*.md")):
        if str(path.relative_to(ROOT)).startswith(SKIP_LINKS[0]):
            continue
        text = without_fences(read(path))
        names = set(re.findall(r"`((?:better|wp|wordpress)-[a-z0-9-]+|[a-z0-9-]+-(?:review|driven-development))`", text))
        names |= set(re.findall(r"`([a-z0-9]+(?:-[a-z0-9]+)+)` skill\b", text))
        # A companion skill may be named when the text says where it comes from.
        companions = set()
        if "imagewize/gleeman" in text:
            companions |= COMPANION_SKILLS | {"real-browser-control"}
        if "imagewize/warder" in text:
            companions |= WARDER_SKILLS
        for name in sorted(names - known - companions):
            fail(path, f"names a missing skill: {name}")
        for name in sorted(set(re.findall(r"`/([a-z][a-z0-9-]*)`", text)) - known - companions - NOT_COMMANDS):
            fail(path, f"names a missing slash command: /{name}")
        if "upstream sibling skill" in text:
            fail(path, "points to an upstream sibling skill that is not here")
        for target in sorted(set(re.findall(r"(?<![\w./])(?:\.\./)+[\w./-]+\.md", text))):
            if not (path.parent / target).exists():
                fail(path, f"points to a missing file: {target}")


def check_agents(skills):
    agents = ROOT / "agents"
    bases = sorted(p for p in agents.glob("*.toml") if not p.stem.endswith("-subagent"))
    for path in agents.glob("*-subagent.toml"):
        if not (agents / f"{path.stem.removesuffix('-subagent')}.toml").exists():
            fail(path, "no matching base profile")
    for path in bases:
        text = read(path)
        try:
            profile = tomllib.loads(text)
        except tomllib.TOMLDecodeError as e:
            fail(path, f"invalid TOML: {e}")
            continue
        for key in ("display_name", "description", "instructions"):
            if not profile.get(key):
                fail(path, f"no {key}")
        for skill in profile.get("enabled_skills", []):
            if re.fullmatch(r"[a-z0-9-]+", skill) and skill not in skills and skill not in COMPANION_SKILLS:
                fail(path, f"enabled_skills names a missing skill: {skill}")
        # Same edits as the loop in agents/README.md, "Spawnable subagent copies".
        want = re.sub(r'^display_name = "(.*)"$', r'display_name = "\1 (subagent)"', text, flags=re.M)
        want = re.sub(r'^agent_type = "agent"$', 'agent_type = "subagent"', want, flags=re.M)
        copy = agents / f"{path.stem}-subagent.toml"
        if not copy.exists() or read(copy) != SUBAGENT_HEADER.format(n=path.stem) + want:
            fail(copy, "missing or stale; regenerate it with the loop in agents/README.md")
    return bases


def check_counts(skills, bases):
    path = ROOT / "README.md"
    text = read(path)
    prompts = [p for p in (ROOT / "prompts").iterdir() if p.is_dir()]
    for label, want in (("Skills", len(skills)), ("Agents", len(bases)), ("Prompts", len(prompts))):
        for where, pattern in (
            ("badge", rf"badge/{label.lower()}-(\d+)-"),
            ("table", rf"^\| \[{label}\]\([^)]*\) \| (\d+) \|"),
        ):
            m = re.search(pattern, text, re.M)
            if not m or int(m[1]) != want:
                fail(path, f"{label} {where} says {m[1] if m else 'nothing'}, the repository has {want}")
    areas = re.search(r"^Skills by area: (.+)$", text, re.M)
    total = sum(map(int, re.findall(r"\((\d+)\)", areas[1]))) if areas else 0
    if total != len(skills):
        fail(path, f"'Skills by area' adds up to {total}, the repository has {len(skills)}")


def check_version():
    path = ROOT / "claude-code/.claude-plugin/plugin.json"
    version = json.loads(read(path)).get("version")
    json.loads(read(ROOT / ".claude-plugin/marketplace.json"))
    m = re.search(r"^## \[(\d+\.\d+\.\d+)\]", read(ROOT / "CHANGELOG.md"), re.M)
    if not m or m[1] != version:
        fail(path, f"version {version} is not the latest CHANGELOG release ({m[1] if m else 'none'})")


def main():
    check_links()
    skills = check_skills()
    check_skill_versions(skills)
    check_references(skills)
    bases = check_agents(skills)
    check_counts(skills, bases)
    check_version()
    for e in errors:
        print(e, file=sys.stderr)
    print(f"{len(errors)} fault(s) in {len(skills)} skills and {len(bases)} agents")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
