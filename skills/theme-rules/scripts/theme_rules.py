#!/usr/bin/env python3
"""theme-rules: turn a block theme's theme.json (and CSS) into agent house rules.

  theme_rules.py THEME_DIR                 print the generated rules block
  theme_rules.py THEME_DIR --write FILE    insert/refresh the block in FILE (AGENTS.md)
  theme_rules.py THEME_DIR --check FILE    exit 1 if FILE's block is stale vs theme.json
  theme_rules.py THEME_DIR --lint          report hardcoded values that have a preset
  theme_rules.py THEME_DIR --lint --changed [BASE]
                                           only lines added since BASE (default HEAD:
                                           uncommitted work), plus untracked files
  add --strict to --lint to exit 1 on any finding.
  add --parent DIR for a child theme whose parent is not a sibling folder.

Child themes: if style.css has a `Template:` line, the parent's theme.json is loaded from
the sibling folder (or --parent) and merged the way WordPress does it (child values win,
lists such as the color palette are replaced as a whole). CSS is scanned in both folders.
--write and --check refuse a child theme whose parent cannot be found.

Python 3.8+, standard library only. Only the text between the START/END markers is
ever rewritten; everything else in FILE (your hand-written overrides) is left alone.
"""
import argparse, hashlib, json, os, re, subprocess, sys

START = "<!-- theme-rules:start"
END = "<!-- theme-rules:end -->"
SKIP_DIRS = {"node_modules", "vendor", ".git", "build", "dist", "tests", "languages"}
CSS_EXT = (".css", ".scss")
MARKUP_EXT = (".php", ".html", ".css", ".scss", ".js", ".blade.php")
HEX = re.compile(r"#[0-9a-fA-F]{3,8}\b")


def read_json(theme):
    path = os.path.join(theme, "theme.json")
    if not os.path.isfile(path):
        return None, ""
    with open(path, encoding="utf-8") as f:
        raw = f.read()
    return json.loads(raw), raw


def template_of(theme):
    """The `Template:` slug from style.css, or None when the theme is not a child."""
    path = os.path.join(theme, "style.css")
    if not os.path.isfile(path):
        return None
    head = open(path, encoding="utf-8", errors="ignore").read(8192)
    m = re.search(r"^[ \t*]*Template:[ \t]*(\S+)", head, re.M | re.I)
    return m.group(1) if m else None


def find_parent(theme, template, explicit=None):
    if explicit:
        return os.path.expanduser(explicit)
    path = os.path.join(os.path.dirname(os.path.abspath(theme)), template)
    return path if os.path.isdir(path) else None


def merge(parent, child):
    """WordPress theme.json merge: dicts merge by key, everything else (lists) is replaced."""
    if isinstance(parent, dict) and isinstance(child, dict):
        out = dict(parent)
        for k, v in child.items():
            out[k] = merge(parent[k], v) if k in parent else v
        return out
    return child


def load(theme, parent_arg=None):
    """Returns (data, raw, parent_dir, notes). raw is what the staleness hash is built from."""
    data, raw = read_json(theme)
    template = template_of(theme)
    if not template:
        if data is None:
            sys.exit("no theme.json in %s" % theme)
        return data, raw, None, []
    pdir = find_parent(theme, template, parent_arg)
    if not pdir or not os.path.isdir(pdir):
        if data is None:
            sys.exit("no theme.json in %s, and its parent `%s` was not found (use --parent DIR)" % (theme, template))
        return data, raw, None, ["child theme of `%s`, but the parent was not found (use --parent DIR)" % template]
    pdata, praw = read_json(pdir)
    if pdata is None:
        sys.exit("no theme.json in parent %s" % pdir)
    notes = []
    if data is None:
        merged, raw = pdata, praw
    else:
        merged, raw = merge(pdata, data), praw + "\n" + raw
        _, pp = settings(pdata)
        _, cp = settings(data)
        if cp:
            missing = [c["slug"] for c in pp if c.get("slug") not in {x.get("slug") for x in cp}]
            if missing:
                notes.append("the child palette replaces the parent's and lacks %d parent slug(s): %s"
                             % (len(missing), ", ".join(missing)))
    return merged, raw, pdir, notes


def norm_hex(h):
    h = h.lower()
    if len(h) == 4:
        h = "#" + "".join(c * 2 for c in h[1:])
    return h[:7] if len(h) in (7, 9) else h


def walk(theme, exts):
    for root, dirs, files in os.walk(theme):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and not d.startswith(".")]
        for name in files:
            if name.endswith(exts):
                yield os.path.join(root, name)


def settings(data):
    s = data.get("settings", {})
    palette = s.get("color", {}).get("palette", [])
    if isinstance(palette, dict):  # {theme: [...]} form
        palette = palette.get("theme", [])
    return s, palette


def css_facts(*themes):
    props, important, hexes, files = set(), 0, 0, 0
    for theme in themes:
        for p in walk(theme, CSS_EXT):
            if "/public/" in p or p.endswith(".min.css"):
                continue
            files += 1
            t = open(p, encoding="utf-8", errors="ignore").read()
            props.update(m for m in re.findall(r"(--[a-z0-9-]+)\s*:", t) if not m.startswith("--wp--"))
            important += t.count("!important")
            hexes += len(HEX.findall(t))
    return sorted(props), important, hexes, files


def variation_dirs(theme, parent):
    return [d for d in (os.path.join(theme, "styles"), os.path.join(parent, "styles") if parent else None)
            if d and os.path.isdir(d)]


def generate(theme, data, raw, parent=None):
    s, palette = settings(data)
    digest = hashlib.sha1(raw.encode()).hexdigest()[:10]
    out = []
    a = out.append
    a("%s hash=%s generated-from=theme.json -->" % (START, digest))
    a("## Theme rules (generated from `theme.json`)")
    a("")
    if parent:
        a("Child theme: parent `%s` merged with this theme's `theme.json` (the child's color palette, if it has one, replaces the parent's whole)." % os.path.basename(os.path.abspath(parent)))
        a("")
    a("Regenerate with `theme_rules.py <theme> --write AGENTS.md` after any `theme.json` change. "
      "Do not edit between the markers; put your own rules in the overrides section below.")
    a("")
    a("**Rules**")
    a("")
    a("- `theme.json` first, CSS last. If a value exists as a preset below, use the preset; never type its hex, px or rem value.")
    a("- Reference a color as `var:preset|color|SLUG` in block attributes and `var(--wp--preset--color--SLUG)` in CSS. Never a hex code that matches a palette color.")
    a("- A custom property the theme already defines (listed under Existing CSS) may be used instead of the preset when it exists to follow style variations; say so in a comment. Never define a new one for a value that has a preset.")
    a("- Do not add `!important`. If a style does not win, fix specificity or move it into `theme.json`.")
    a("- Do not invent a slug. A slug that is not listed here does not exist.")
    a("")
    if palette:
        a("**Colors** (%d)" % len(palette))
        a("")
        a("| Slug | Hex | Name |")
        a("|---|---|---|")
        for c in palette:
            a("| `%s` | `%s` | %s |" % (c.get("slug"), c.get("color"), c.get("name", "")))
        a("")
    fams = s.get("typography", {}).get("fontFamilies", [])
    if fams:
        a("**Font families** — `var:preset|font-family|SLUG` / `var(--wp--preset--font-family--SLUG)`")
        a("")
        for f in fams:
            first = f.get("fontFamily", "").split(",")[0].strip().strip('"')
            a("- `%s` — %s" % (f.get("slug"), first))
        a("")
    sizes = s.get("typography", {}).get("fontSizes", [])
    if sizes:
        a("**Font sizes** — `var:preset|font-size|SLUG`")
        a("")
        a(", ".join("`%s` (%s)" % (z.get("slug"), z.get("size")) for z in sizes))
        a("")
    sp = s.get("spacing", {}).get("spacingSizes", [])
    if sp:
        a("**Spacing** — `var:preset|spacing|SLUG`")
        a("")
        a(", ".join("`%s` (%s)" % (z.get("slug"), z.get("size")) for z in sp))
        a("")
    lay = s.get("layout", {})
    if lay:
        a("**Layout:** content `%s`, wide `%s`." % (lay.get("contentSize", "-"), lay.get("wideSize", "-")))
        a("")
    shadows = s.get("shadow", {}).get("presets", [])
    if shadows:
        a("**Shadows** — `var:preset|shadow|SLUG`: " + ", ".join("`%s`" % z.get("slug") for z in shadows))
        a("")
    custom = s.get("custom", {})
    if custom:
        a("**Custom values** (`--wp--custom--…`): " + ", ".join("`%s`" % k for k in custom))
        a("")
    names = []
    for vdir in variation_dirs(theme, parent):
        for fn in sorted(os.listdir(vdir)):
            if fn.endswith(".json"):
                try:
                    names.append(json.load(open(os.path.join(vdir, fn), encoding="utf-8")).get("title", fn))
                except ValueError:
                    names.append(fn)
    if names:
        a("**Style variations** (`styles/`): " + ", ".join(names) + ". They override the palette, so a slug keeps its meaning but not its hex.")
        a("")
    props, imp, hexes, files = css_facts(*([theme, parent] if parent else [theme]))
    a("**Existing CSS** (%d files scanned): %d `!important`, %d hex literals. Add none to either." % (files, imp, hexes))
    if props:
        a("Custom properties already defined: " + ", ".join("`%s`" % p for p in props[:20]) + (" …" if len(props) > 20 else ""))
    a("")
    a(END)
    return "\n".join(out), digest


def write(path, block):
    text = open(path, encoding="utf-8").read() if os.path.isfile(path) else ""
    pat = re.compile(re.escape(START) + r".*?" + re.escape(END), re.S)
    if pat.search(text):
        text = pat.sub(lambda m: block, text)
    else:
        text = text.rstrip("\n") + ("\n\n" if text else "") + block + \
            "\n\n## Theme overrides (hand-written)\n\nYour own rules go here. `theme_rules.py` never touches this section.\n"
    open(path, "w", encoding="utf-8").write(text)


def check(path, digest):
    text = open(path, encoding="utf-8").read() if os.path.isfile(path) else ""
    m = re.search(re.escape(START) + r" hash=([0-9a-f]+)", text)
    if not m:
        print("no theme-rules block in %s" % path)
        return 1
    if m.group(1) != digest:
        print("STALE: block hash %s, theme.json hash %s. Regenerate with --write." % (m.group(1), digest))
        return 1
    print("ok: block matches theme.json (%s)" % digest)
    return 0


def changed_lines(theme, base):
    """{relpath: set(line numbers) or None for a whole new file}, paths relative to theme."""
    def git(*args):
        r = subprocess.run(["git"] + list(args), cwd=theme, capture_output=True, text=True)
        if r.returncode:
            sys.exit("git failed in %s: %s" % (theme, r.stderr.strip()))
        return r.stdout
    out, cur = {}, None
    for line in git("diff", "-U0", "--no-color", "--relative", base, "--", ".").splitlines():
        if line.startswith("+++ "):
            cur = None if line.endswith("/dev/null") else line[6:] if line.startswith("+++ b/") else line[4:]
            if cur is not None:
                out.setdefault(cur, set())
        elif line.startswith("@@") and cur is not None:
            m = re.search(r"\+(\d+)(?:,(\d+))?", line)
            start, count = int(m.group(1)), int(m.group(2) or 1)
            out[cur].update(range(start, start + count))
    for rel in git("ls-files", "--others", "--exclude-standard", "--", ".").splitlines():
        out[rel] = None
    return out


def lint(theme, data, only=None, parent=None):
    s, palette = settings(data)
    by_hex = {norm_hex(c["color"]): c["slug"] for c in palette if str(c.get("color", "")).startswith("#")}
    slugs = {c["slug"] for c in palette} | {"current", "transparent"}
    for vdir in variation_dirs(theme, parent):  # variations may define their own slugs
        for fn in os.listdir(vdir):
            if fn.endswith(".json"):
                try:
                    _, vp = settings(json.load(open(os.path.join(vdir, fn), encoding="utf-8")))
                    slugs |= {c["slug"] for c in vp}
                except ValueError:
                    pass
    findings = []
    for p in walk(theme, MARKUP_EXT):
        rel = os.path.relpath(p, theme)
        if only is not None and rel not in only:
            continue
        keep = only.get(rel) if only is not None else None
        if rel.startswith(("public", "styles")) or rel.endswith(".min.css") or rel == "theme.json":
            continue
        for n, line in enumerate(open(p, encoding="utf-8", errors="ignore"), 1):
            if keep is not None and n not in keep:
                continue
            for h in HEX.findall(line):
                slug = by_hex.get(norm_hex(h))
                if slug:
                    findings.append((rel, n, "hex %s is preset `%s`" % (h, slug)))
            if "!important" in line:
                findings.append((rel, n, "!important"))
            for slug in re.findall(r"var:preset\|color\|([a-z0-9-]+)", line) + \
                    re.findall(r"--wp--preset--color--([a-z0-9-]+)", line):
                if slug not in slugs:
                    findings.append((rel, n, "unknown color slug `%s`" % slug))
    for rel, n, msg in findings:
        print("%s:%d  %s" % (rel, n, msg))
    kinds = {}
    for _, _, m in findings:
        k = "hex-matches-preset" if m.startswith("hex") else ("important" if m == "!important" else "unknown-slug")
        kinds[k] = kinds.get(k, 0) + 1
    print("\n%d findings: %s" % (len(findings), ", ".join("%s %d" % kv for kv in sorted(kinds.items())) or "none"))
    return findings


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("theme")
    ap.add_argument("--write", metavar="FILE")
    ap.add_argument("--check", metavar="FILE")
    ap.add_argument("--lint", action="store_true")
    ap.add_argument("--changed", nargs="?", const="HEAD", metavar="BASE",
                    help="with --lint: only lines added since BASE (default HEAD) and untracked files")
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--parent", metavar="DIR", help="parent theme folder (default: sibling named by `Template:`)")
    a = ap.parse_args()
    theme = os.path.expanduser(a.theme)
    data, raw, parent, notes = load(theme, a.parent)
    for n in notes:
        print("warning: " + n, file=sys.stderr)
    if (a.write or a.check) and any("parent was not found" in n for n in notes):
        sys.exit("refusing to %s a partial rules block for a child theme without its parent" % ("write" if a.write else "check"))
    block, digest = generate(theme, data, raw, parent)
    if a.check:
        sys.exit(check(os.path.expanduser(a.check), digest))
    if a.lint:
        only = changed_lines(theme, a.changed) if a.changed else None
        if only is not None:
            print("checking %d changed file(s) since %s" % (len(only), a.changed))
        f = lint(theme, data, only, parent)
        sys.exit(1 if (f and a.strict) else 0)
    if a.write:
        write(os.path.expanduser(a.write), block)
        print("wrote theme rules block (hash %s) to %s" % (digest, a.write))
    else:
        print(block)


if __name__ == "__main__":
    main()
