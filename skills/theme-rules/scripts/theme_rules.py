#!/usr/bin/env python3
"""theme-rules: turn a block theme's theme.json (and CSS) into agent house rules.

  theme_rules.py THEME_DIR                 print the generated rules block
  theme_rules.py THEME_DIR --write FILE    insert/refresh the block in FILE (AGENTS.md)
  theme_rules.py THEME_DIR --check FILE    exit 1 if FILE's block is stale vs theme.json
  theme_rules.py THEME_DIR --lint          report hardcoded values that have a preset
  theme_rules.py THEME_DIR --lint --changed [BASE]
                                           only lines added since BASE (default HEAD:
                                           uncommitted work), plus untracked files
  theme_rules.py THEME_DIR --audit         report structural faults: reserved preset slugs, anchor and id
                                           that do not match, unnamed groups, raw colors and font sizes,
                                           blocks registered in the theme. Takes --changed too. --all lists
                                           every value to review instead of three per kind.
  add --strict to --lint or --audit to exit 1 on any finding (for --audit: any fault).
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
    try:
        return json.loads(raw), raw
    except ValueError as e:
        sys.exit("%s does not parse, so WordPress ignores it: %s" % (path, e))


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


# A preset class is .has-SLUG-color, .has-SLUG-font-size and so on, printed with !important. With these slugs it is
# also a class core puts on blocks itself: on any block with a text, link or border color or a custom font size, on
# Social Icons with an icon color, and on highlighted text. Read in WordPress 7.2.
RESERVED = {
    "palette": {"text": "has-text-color", "link": "has-link-color", "border": "has-border-color",
                "icon": "has-icon-color", "inline": "has-inline-color"},
    "fontSizes": {"custom": "has-custom-font-size"},
}
BLOCK = re.compile(r"<!--\s+(?P<close>/)?wp:(?P<name>[a-z][a-z0-9_-]*(?:/[a-z][a-z0-9_-]*)?)\s+"
                   r"(?P<attrs>\{(?:(?!\}\s+/?-->).)*\}\s+)?(?P<void>/)?-->", re.S)
PHP = re.compile(r"<\?(?:php|=).*?(?:\?>|\Z)", re.S)
FULL_HEX = re.compile(r"#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\Z")
RAW_COLOR = re.compile(r"#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgb|hsl)a?\([^()]*\)")
RAW_SIZE = re.compile(r"(\d*\.?\d+)(px|rem)\Z")
DECLARATION = re.compile(r"(?<=[{;\s])(-{0,2}[a-zA-Z][\w-]*)\s*:\s*([^;{}]+)(?=[;}])")
NOT_A_STYLE = {"url", "href", "label", "content", "anchor", "metadata", "className"}


def keep_lines(text):
    return "\n" * text.count("\n")


def line_at(text, pos):
    return text.count("\n", 0, pos) + 1


def without_comments(text):
    """CSS, JS or PHP without its comments; a comment mark inside a quoted string stays."""
    return re.sub(r"(\"(?:\\.|[^\"\\\n])*\"|'(?:\\.|[^'\\\n])*')|/\*.*?\*/|(?<![:\w])//[^\n]*",
                  lambda m: m.group(1) or keep_lines(m.group(0)), text, flags=re.S)


def px(value):
    m = RAW_SIZE.match(str(value).strip())
    return round(float(m.group(1)) * (16 if m.group(2) == "rem" else 1), 2) if m else None


def strings(node, path=()):
    if isinstance(node, dict):
        for k, v in node.items():
            if k not in NOT_A_STYLE:
                yield from strings(v, path + (k,))
    elif isinstance(node, list):
        for v in node:
            yield from strings(v, path)
    elif isinstance(node, str):
        yield path, node


def read_attrs(raw):
    """Block attributes, or None when PHP in them makes them unreadable."""
    for stand_in in (raw, re.sub(r'(?<!["\w])PHP[0-9a-f]{8}(?!["\w])', "0", raw)):
        try:
            return json.loads(stand_in, strict=False)  # PHP over several lines leaves newlines
        except ValueError:
            pass
    return None


def audit(theme, data, only=None):
    """Returns (faults, reviews), each a list of (file, line, kind, message)."""
    s, palette = settings(data)
    by_hex = {norm_hex(c["color"]): c["slug"] for c in palette if str(c.get("color", "")).startswith("#")}
    typography = s.get("typography", {})
    by_px = {}
    for z in typography.get("fontSizes", []) or []:
        fluid = z.get("fluid", bool(typography.get("fluid")))
        if not fluid and px(z.get("size")) is not None:  # a fluid preset is not its plain size
            by_px.setdefault(px(z["size"]), z["slug"])
    faults, reviews = [], []

    def add(out, rel, line, kind, msg):
        if only is None or (rel in only and (only[rel] is None or line in only[rel])):
            out.append((rel, line, kind, msg))

    def color(rel, line, value, where):
        slug = by_hex.get(norm_hex(value)) if value.startswith("#") and len(value) in (4, 7) else None
        if slug:
            add(faults, rel, line, "raw-color", "%s %s is preset `%s`" % (where, value, slug))
        else:
            base = by_hex.get(norm_hex(value)) if value.startswith("#") and len(value) == 9 else None
            add(reviews, rel, line, "raw-color", "%s %s is %s" % (
                where, value, "preset `%s` with transparency" % base if base else "not in the palette"))

    def size(rel, line, value, where):
        slug = by_px.get(px(value))
        if slug:
            add(faults, rel, line, "raw-font-size", "%s %s is preset `%s`" % (where, value, slug))
        elif px(value) is not None:
            add(reviews, rel, line, "raw-font-size", "%s %s is no preset" % (where, value))

    def read(path):
        return open(path, encoding="utf-8", errors="ignore").read()

    # theme.json and styles/**/*.json
    for path in [os.path.join(theme, "theme.json")] + sorted(walk(os.path.join(theme, "styles"), (".json",))):
        if not os.path.isfile(path):
            continue
        rel, raw = os.path.relpath(path, theme), read(path)
        try:
            doc = json.loads(raw)
        except ValueError as e:
            add(faults, rel, getattr(e, "lineno", 1), "invalid-json", "WordPress ignores this file: %s" % e)
            continue
        own, own_palette = settings(doc)
        for key, presets in (("palette", own_palette), ("fontSizes", own.get("typography", {}).get("fontSizes", []))):
            for preset in presets or []:
                hit = RESERVED[key].get(preset.get("slug"))
                if hit:
                    m = re.search(r'"slug"\s*:\s*"%s"' % preset["slug"], raw)
                    add(faults, rel, line_at(raw, m.start()) if m else 1, "reserved-slug",
                        "%s slug `%s`: WordPress puts its class .%s on blocks itself" % (key, preset["slug"], hit))
        start = raw.find('"styles"')
        for where, value in strings(doc.get("styles", {})):
            line = line_at(raw, max(raw.find(json.dumps(value, ensure_ascii=False), max(start, 0)), 0))
            if where[-1:] == ("css",):
                continue
            if FULL_HEX.match(value):
                color(rel, line, value, ".".join(where))
            elif where[-1:] == ("fontSize",):
                size(rel, line, value, ".".join(where))

    # CSS
    for path in walk(theme, CSS_EXT):
        rel = os.path.relpath(path, theme)
        if rel.startswith("public") or rel.endswith(".min.css"):
            continue
        css = without_comments(read(path))
        css = re.sub(r"url\((?:\"[^\"]*\"|'[^']*'|[^)]*)\)", lambda m: "url()" + keep_lines(m.group(0)), css)
        css = re.sub(r"(var\(--[\w-]+)\s*,[^()]*(?:\([^()]*\))?[^()]*\)", lambda m: m.group(1) + ")" + keep_lines(m.group(0)), css)
        for m in DECLARATION.finditer(css):
            for v in RAW_COLOR.finditer(m.group(2)):
                if "var(" not in v.group(0):
                    color(rel, line_at(css, m.start(2) + v.start()), v.group(0), m.group(1))
            if m.group(1) == "font-size":
                size(rel, line_at(css, m.start(2)), m.group(2).replace("!important", "").strip(), "font-size")

    # Block markup. PHP becomes a stand-in of the same height, equal for equal code.
    for folder in ("templates", "parts", "patterns", "block-templates", "block-template-parts"):
        for path in sorted(walk(os.path.join(theme, folder), (".html", ".php"))):
            rel = os.path.relpath(path, theme)
            raw = PHP.sub(lambda m: "PHP" + hashlib.sha1(m.group(0).encode()).hexdigest()[:8] + keep_lines(m.group(0)), read(path))
            for m in BLOCK.finditer(raw):
                if m.group("close"):
                    continue
                name, line = m.group("name"), line_at(raw, m.start())
                core = "/" not in name or name.startswith("core/")
                attrs = read_attrs(m.group("attrs") or "{}")
                if attrs is None:
                    add(reviews, rel, line, "unreadable", "the attributes of wp:%s could not be read" % name)
                    continue
                if name in ("group", "core/group") and not (attrs.get("metadata") or {}).get("name"):
                    hint = attrs.get("anchor") or attrs.get("className") or attrs.get("tagName") or ""
                    add(faults, rel, line, "unnamed-group", "group%s has no metadata.name" % (" (%s)" % hint if hint else ""))
                for where, value in strings(attrs):
                    if where[-1].endswith("Value") and attrs.get(where[-1][:-5]):
                        continue  # the editor saves iconColorValue beside the slug in iconColor
                    if FULL_HEX.match(value):
                        color(rel, line, value, "wp:%s %s" % (name, ".".join(where)))
                    elif where[-1:] == ("fontSize",):
                        size(rel, line, value, "wp:%s fontSize" % name)
                tag = re.match(r"\s*<[a-zA-Z][^<>]*>", raw[m.end():])
                if m.group("void") or not tag or name.split("/")[-1] in ("html", "freeform", "shortcode", "missing"):
                    continue
                found = re.search(r'\sid="([^"]*)"', tag.group(0))
                el_id, anchor = found.group(1) if found else None, attrs.get("anchor") or None
                if el_id == anchor:
                    continue
                if not core and (anchor is None and el_id in [v for _, v in strings(attrs)]):
                    continue  # a block of a plugin with an id setting of its own
                msg = ("wp:%s has id \"%s\" but no anchor in its comment" % (name, el_id) if anchor is None else
                       "wp:%s has anchor \"%s\" but %s" % (name, anchor, "no id on its element" if el_id is None else "id \"%s\"" % el_id))
                add(faults if core else reviews, rel, line, "anchor-id", msg)

    # Blocks registered by the theme. "build" and "dist" count here: that is where a built block lives.
    for root, dirs, files in os.walk(theme):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS - {"build", "dist"} and not d.startswith(".")]
        for name in files:
            path = os.path.join(root, name)
            rel = os.path.relpath(path, theme)
            if name == "block.json":
                add(faults, rel, 1, "block-in-theme", "a block belongs in a plugin: content that uses it breaks with another theme")
            elif name.endswith((".php", ".js", ".jsx", ".ts", ".tsx")) and not name.endswith(".min.js"):
                text = without_comments(read(path))
                for m in re.finditer(r"(?<![\w>:$])(register_block_type(?:_from_metadata)?|registerBlockType)\s*\(", text):
                    add(faults, rel, line_at(text, m.start()), "block-in-theme", "%s() belongs in a plugin" % m.group(1))
    return faults, reviews


def print_audit(faults, reviews, show_all=False):
    for rel, line, kind, msg in faults:
        print("FAULT   %s:%d  %s: %s" % (rel, line, kind, msg))
    kinds = {}
    for f in reviews:
        kinds.setdefault(f[2], []).append(f)
    for kind, found in sorted(kinds.items()):
        for rel, line, _, msg in found if show_all else found[:3]:
            print("review  %s:%d  %s: %s" % (rel, line, kind, msg))
        if len(found) > 3 and not show_all:
            print("review  ... and %d more %s (--all lists them)" % (len(found) - 3, kind))

    def count(found):
        n = {}
        for f in found:
            n[f[2]] = n.get(f[2], 0) + 1
        return ", ".join("%s %d" % kv for kv in sorted(n.items())) or "none"
    print("\n%d fault(s): %s\n%d to review: %s" % (len(faults), count(faults), len(reviews), count(reviews)))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("theme")
    ap.add_argument("--write", metavar="FILE")
    ap.add_argument("--check", metavar="FILE")
    ap.add_argument("--lint", action="store_true")
    ap.add_argument("--audit", action="store_true")
    ap.add_argument("--all", action="store_true", help="with --audit: list every value to review")
    ap.add_argument("--changed", nargs="?", const="HEAD", metavar="BASE",
                    help="with --lint or --audit: only lines added since BASE (default HEAD) and untracked files")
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
    if a.audit:
        only = changed_lines(theme, a.changed) if a.changed else None
        if only is not None:
            print("checking %d changed file(s) since %s" % (len(only), a.changed))
        faults, reviews = audit(theme, data, only)
        print_audit(faults, reviews, a.all)
        sys.exit(1 if (faults and a.strict) else 0)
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
