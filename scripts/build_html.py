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
    if b.divs or not h.module:
        raise SystemExit(f"build failed: src/body.html is truncated or unbalanced (open divs: {b.divs}, app module script found: {h.module})")
tpl = rd("src/template.html")
js = rd("src/assets.js") + "\n" + rd("src/eclipses.js") + "\n" + "\n".join(rd(p) for p in sorted(os.path.relpath(x, ROOT).replace("\\", "/") for x in glob.glob(os.path.join(ROOT, "src/js/*.js"))))
body = rd("src/body.html")
html = tpl.replace("/*__CSS__*/", rd("src/style.css")).replace("<!--__BODY__-->", body).replace("/*__JS__*/", js)
check(body, html)
out = os.path.join(ROOT, "site", "index.html")
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "w", encoding="utf-8", newline="\n") as f:
    f.write(html)
print(f"wrote {out}: {os.path.getsize(out)/1024/1024:.2f} MB")
