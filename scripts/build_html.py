"""Assemble site/index.html from src/ (template + css + body + assets + js modules)."""
import os, glob
from html.parser import HTMLParser
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, "..")
def rd(p):
    with open(os.path.join(ROOT, p), encoding="utf-8", newline="") as f:
        return f.read().replace("\r\n", "\n")
class Shell(HTMLParser):
    """Guard: a cut-off tag or quote in body.html silently swallows the app's <script> tags."""
    def __init__(self):
        super().__init__()
        self.divs, self.module = 0, False
    def handle_starttag(self, tag, attrs):
        self.divs += tag == "div"
        self.module |= tag == "script" and dict(attrs).get("type") == "module"
    def handle_endtag(self, tag):
        self.divs -= tag == "div"
def check(body, html):
    b, h = Shell(), Shell()
    b.feed(body); b.close(); h.feed(html); h.close()
    import re, collections
    dups = [k for k, v in collections.Counter(re.findall(r'\sid="([^"]+)"', body)).items() if v > 1]
    if dups:
        raise SystemExit("build failed: duplicate element ids in src/body.html: " + ", ".join(dups))
    if b.divs or not h.module:
        raise SystemExit(f"build failed: src/body.html is truncated or unbalanced (open divs: {b.divs}, app module script found: {h.module})")
import shutil, subprocess, tempfile
def check_js(name, code):
    """Guard: a truncated or broken JS file would ship a dead app. Parse every piece, and the assembled module, with node --check."""
    node = shutil.which("node")
    if not node:
        print("warning: node not found; JS syntax check skipped"); return
    with tempfile.TemporaryDirectory() as d:
        f = os.path.join(d, "check.mjs")
        with open(f, "w", encoding="utf-8", newline="\n") as fh: fh.write(code)
        r = subprocess.run([node, "--check", f], capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(f"build failed: JavaScript syntax error in {name}:\n{r.stderr.strip()[:1200]}")
tpl = rd("src/template.html")
js = rd("src/assets.js") + "\n" + rd("src/eclipses.js") + "\n" + "\n".join(rd(p) for p in sorted(os.path.relpath(x, ROOT).replace("\\", "/") for x in glob.glob(os.path.join(ROOT, "src/js/*.js"))))
body = rd("src/body.html")
html = tpl.replace("/*__CSS__*/", rd("src/style.css")).replace("<!--__BODY__-->", body).replace("/*__JS__*/", js)
check(body, html)
for _p in ["src/assets.js", "src/eclipses.js"] + sorted(os.path.relpath(x, ROOT).replace("\\", "/") for x in glob.glob(os.path.join(ROOT, "src/js/*.js"))):
    check_js(_p, rd(_p))
check_js("assembled app module", js)
out = os.path.join(ROOT, "site", "index.html")
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "w", encoding="utf-8", newline="\n") as f:
    f.write(html)
print(f"wrote {out}: {os.path.getsize(out)/1024/1024:.2f} MB")
