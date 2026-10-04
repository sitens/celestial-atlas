"""Validate generated /atlas/learn pages: python scripts/check_learn.py [DIR] [--net]
Checks title/description length + uniqueness, canonical, JSON-LD parse, single h1, img alt, internal links/anchors/images, optional external links."""
import os, re, sys, json
from html.parser import HTMLParser
from urllib.parse import urlparse, urldefrag

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:] if not a.startswith("--")]
OUT = args[0] if args else os.path.join(ROOT, "data", "learn_out")
NET = "--net" in sys.argv
PFX = "/atlas/learn/"
bad = []; ext = set()

class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.ids = set(); s.links = []; s.imgs = []; s.h1 = 0; s.ld = []; s._ld = False; s.title = ""; s._t = False; s.meta = {}; s.canon = None
    def handle_starttag(s, t, a):
        a = dict(a)
        if "id" in a: s.ids.add(a["id"])
        if t == "a" and "href" in a: s.links.append(a["href"])
        if t == "img": s.imgs.append(a)
        if t == "h1": s.h1 += 1
        if t == "script" and a.get("type") == "application/ld+json": s._ld = True; s.ld.append("")
        if t == "title": s._t = True
        if t == "meta" and (a.get("name") or a.get("property")): s.meta[a.get("name") or a.get("property")] = a.get("content", "")
        if t == "link" and a.get("rel") == "canonical": s.canon = a.get("href")
    def handle_endtag(s, t):
        if t == "script": s._ld = False
        if t == "title": s._t = False
    def handle_data(s, d):
        if s._ld: s.ld[-1] += d
        if s._t: s.title += d

def local(path):
    p = path[len(PFX):] if path.startswith(PFX) else None
    if p is None: return None
    f = os.path.join(OUT, p)
    return os.path.join(f, "index.html") if (p == "" or p.endswith("/")) else f

pages = {}
for d, _, fs in os.walk(OUT):
    for f in fs:
        if f == "index.html":
            rel = os.path.relpath(d, OUT).replace("\\", "/"); rel = "" if rel == "." else rel + "/"
            p = P(); p.feed(open(os.path.join(d, f), encoding="utf-8").read()); pages[rel] = p
titles = {}
for rel, p in sorted(pages.items()):
    url = PFX + rel
    def fail(m): bad.append(f"{url}: {m}")
    t = p.title.strip(); dsc = p.meta.get("description", "")
    if not (20 <= len(t) <= 70): fail(f"title length {len(t)}: {t}")
    if not (80 <= len(dsc) <= 165): fail(f"description length {len(dsc)}")
    if t in titles: fail("duplicate title with " + titles[t])
    titles[t] = url
    if p.h1 != 1: fail(f"h1 count {p.h1}")
    if p.canon != "https://siten.ai" + url: fail(f"canonical {p.canon}")
    for k in ("og:title", "og:description", "og:image", "twitter:card"):
        if k not in p.meta: fail("missing " + k)
    if not p.ld: fail("no JSON-LD")
    for j in p.ld:
        try: json.loads(j)
        except Exception as e: fail("bad JSON-LD " + str(e))
    for im in p.imgs:
        if not im.get("alt"): fail("img without alt " + im.get("src", ""))
        l = local(im.get("src", ""))
        if l and not os.path.exists(l): fail("missing image " + im["src"])
    for h in p.links:
        h2, frag = urldefrag(h)
        if h.startswith("http"): ext.add(h2); continue
        if h.startswith("mailto:"): continue
        if h2 == "":  # same-page anchor
            if frag and frag not in p.ids: fail("dead anchor #" + frag)
            continue
        if h2.startswith(PFX):
            l = local(h2)
            if not os.path.exists(l): fail("dead link " + h); continue
            if frag:
                tgt = pages.get(h2[len(PFX):])
                if tgt is not None and frag not in tgt.ids: fail("dead anchor " + h)
        elif h2.startswith("/atlas/") or h2 == "/": pass
        else: fail("odd link " + h)
if NET:
    import urllib.request, concurrent.futures as cf
    def chk(u):
        for m in ("HEAD", "GET"):
            try:
                r = urllib.request.urlopen(urllib.request.Request(u, method=m, headers={"User-Agent": "Mozilla/5.0 link-check"}), timeout=20)
                return u, r.status
            except Exception as e:
                err = str(e)
        return u, err
    with cf.ThreadPoolExecutor(8) as ex:
        for u, st in ex.map(chk, sorted(ext)):
            if st != 200: bad.append(f"external {u}: {st}")
print(f"{len(pages)} pages, {len(ext)} external links, titles ok={len(titles)}")
for b in bad: print("FAIL", b)
print("ALL OK" if not bad else f"{len(bad)} problems")
sys.exit(1 if bad else 0)
