"""Build the static, crawlable documentation site for Celestial Atlas (https://siten.ai/atlas/learn/).

    python scripts/build_learn.py [OUT_DIR]

Content lives in scripts/learn/pages_*.py (each defines PAGES = [dict(...)]). Output: one index.html per page + learn.css + img/*.jpg +
llms-full.txt + learn-sitemap.xml (+ a robots-friendly structure). Pages are plain HTML (no JavaScript) so they load fast, are indexable,
and never get in the way of the 3-D app, which stays at /atlas/.
"""
import html, importlib, json, os, re, sys, datetime
from html.parser import HTMLParser

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "scripts"))
OUT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.abspath(os.path.join(ROOT, "..", "siten-ai", "site", "public", "atlas", "learn"))
BASE = "https://siten.ai/atlas/learn/"
APP = "https://siten.ai/atlas/"
TODAY = datetime.date.today().isoformat()
VERSION = "1.6.0"
esc = html.escape

# ---------------------------------------------------------------- content
PAGES = []
for mod in ("pages_a", "pages_b", "pages_c", "pages_d"):
    m = importlib.import_module("learn." + mod)
    PAGES += m.PAGES
from learn.glossary import TERMS
from learn.faq import FAQ
BY = {p["slug"]: p for p in PAGES}
ORDER = [p["slug"] for p in PAGES]

# ---------------------------------------------------------------- images
def make_images():
    from PIL import Image
    os.makedirs(os.path.join(OUT, "img"), exist_ok=True)
    seen = {}
    for p in PAGES + [HUB, GLOSS, FAQP]:
        src = p.get("image")
        if not src:
            continue
        path = os.path.join(ROOT, src)
        im = Image.open(path).convert("RGB")
        w = 1200; h = round(im.height * w / im.width)
        im.resize((w, h), Image.LANCZOS).save(os.path.join(OUT, "img", (p["slug"] or "learn") + ".jpg"), "JPEG", quality=80, optimize=True, progressive=True)
        p["_size"] = (w, h)
        # 1200x630 social card (cover crop)
        r = max(1200 / im.width, 630 / im.height); im2 = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
        l = (im2.width - 1200) // 2; t = (im2.height - 630) // 2
        im2.crop((l, t, l + 1200, t + 630)).save(os.path.join(OUT, "img", (p["slug"] or "learn") + "-og.jpg"), "JPEG", quality=82, optimize=True, progressive=True)

# ---------------------------------------------------------------- helpers
class T2(HTMLParser):
    def __init__(self):
        super().__init__(); self.out = []; self.skip = 0
    def handle_starttag(self, tag, a):
        if tag in ("script", "style"): self.skip += 1
        if tag in ("h1", "h2", "h3", "p", "li", "tr", "dt", "dd", "figcaption", "br"): self.out.append("\n")
        if tag in ("h2",): self.out.append("\n## ")
        if tag in ("h3",): self.out.append("\n### ")
        if tag == "h1": self.out.append("# ")
        if tag == "li": self.out.append("- ")
        if tag in ("td", "th"): self.out.append(" | ")
    def handle_endtag(self, tag):
        if tag in ("script", "style"): self.skip -= 1
    def handle_data(self, d):
        if not self.skip: self.out.append(d)
def text_of(h):
    p = T2(); p.feed(h); t = "".join(p.out)
    return re.sub(r"\n{3,}", "\n\n", re.sub(r"[ \t]+", " ", t)).strip()

def words(h): return len(re.findall(r"\w+", text_of(h)))
def link_app(hash_):
    return APP + ("#" + hash_ if hash_ else "")

CSS = """:root{color-scheme:dark light;--bg:#05070f;--panel:#0d1220;--line:#1f2a44;--txt:#dfe6f5;--dim:#9aa8c4;--acc:#ffb454;--acc2:#6ad1ff;--link:#8fc8ff}
@media (prefers-color-scheme:light){:root{--bg:#f6f8fc;--panel:#fff;--line:#d5dcec;--txt:#141a2b;--dim:#4a5877;--acc:#a85d00;--acc2:#0b5f8a;--link:#0b5f8a}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--txt);font:17px/1.68 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Devanagari",sans-serif}
a{color:var(--link);text-underline-offset:2px}a:hover{color:var(--acc)}
.skip{position:absolute;left:-999px;top:8px;background:var(--acc);color:#000;padding:8px 14px;border-radius:8px;z-index:9}.skip:focus{left:8px}
header.top{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:12px max(16px,calc(50% - 480px));border-bottom:1px solid var(--line);background:var(--panel)}
.brand{font-weight:650;color:var(--txt);text-decoration:none;letter-spacing:.01em}.brand b{color:var(--acc)}
.cta{display:inline-block;background:var(--acc);color:#111;font-weight:650;text-decoration:none;padding:8px 16px;border-radius:999px;font-size:15px}.cta:hover{color:#000;filter:brightness(1.08)}
.cta.ghost{background:transparent;color:var(--link);border:1px solid var(--line)}
main{max-width:800px;margin:0 auto;padding:24px 16px 56px}
.crumbs{font-size:14px;color:var(--dim);margin:0 0 6px}.crumbs a{color:var(--dim)}
h1{font-size:clamp(28px,5vw,40px);line-height:1.18;margin:.2em 0 .35em;letter-spacing:-.01em}
h2{font-size:clamp(22px,3.4vw,27px);line-height:1.25;margin:2.1em 0 .5em;padding-top:.2em;border-top:1px solid var(--line)}
h3{font-size:19px;margin:1.5em 0 .3em}
.lede{font-size:clamp(18px,2.4vw,21px);color:var(--txt);margin:.2em 0 1em}.meta{color:var(--dim);font-size:14px;margin:.2em 0 1.2em}
figure{margin:1.2em 0}figure img{width:100%;height:auto;border-radius:12px;border:1px solid var(--line);display:block}figcaption{font-size:14px;color:var(--dim);margin-top:6px}
.cta-row{display:flex;gap:10px;flex-wrap:wrap;margin:1em 0 1.4em}
.facts{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:6px 16px 10px;margin:1.4em 0}.facts h2{border:0;margin:.7em 0 .3em;font-size:18px;text-transform:uppercase;letter-spacing:.08em;color:var(--dim)}
.facts dl{display:grid;grid-template-columns:minmax(120px,38%) 1fr;gap:6px 14px;margin:0}.facts dt{color:var(--dim)}.facts dd{margin:0;font-variant-numeric:tabular-nums}
@media (max-width:560px){.facts dl{grid-template-columns:1fr}.facts dt{margin-top:6px}}
nav.toc{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 16px;margin:1.2em 0;font-size:16px}nav.toc b{display:block;color:var(--dim);font-size:13px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:4px}nav.toc ol{margin:0;padding-left:20px;columns:2;column-gap:28px}@media (max-width:560px){nav.toc ol{columns:1}}
.tw{overflow-x:auto;margin:1em 0}table{border-collapse:collapse;width:100%;font-size:15px;min-width:480px}th,td{border:1px solid var(--line);padding:7px 10px;text-align:left;vertical-align:top}th{background:var(--panel);color:var(--dim);font-weight:600}
.note{border-left:3px solid var(--acc);background:var(--panel);padding:10px 14px;border-radius:0 10px 10px 0;margin:1.2em 0;font-size:16px}
.real,.model{display:inline-block;font-size:12px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;padding:1px 8px;border-radius:999px;margin-right:6px;vertical-align:1px}.real{background:#133b27;color:#7dffb0}.model{background:#3b2a10;color:#ffcf8a}
@media (prefers-color-scheme:light){.real{background:#d6f5e3;color:#0b5a2e}.model{background:#ffe9c7;color:#7a4200}}
.faq h3{margin-top:1.1em}.faq p{margin:.2em 0 .9em}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;margin:1em 0}.card{display:block;background:var(--panel);border:1px solid var(--line);border-radius:12px;overflow:hidden;text-decoration:none;color:var(--txt)}.card:hover{border-color:var(--acc)}.card img{width:100%;height:auto;aspect-ratio:1200/630;object-fit:cover;display:block}.card div{padding:10px 14px 14px}.card b{display:block;color:var(--txt)}.card span{font-size:14px;color:var(--dim)}
.related ul,.sources ul{padding-left:20px}.sources li,.related li{margin:.25em 0}
dl.gloss dt{font-weight:650;margin-top:1em;color:var(--acc)}dl.gloss dd{margin:.1em 0 0}
footer{border-top:1px solid var(--line);padding:22px max(16px,calc(50% - 400px));color:var(--dim);font-size:14px}footer a{color:var(--dim)}
:focus-visible{outline:2px solid var(--acc2);outline-offset:2px}
@media print{header.top,.cta,.cta-row,nav.toc{display:none}body{background:#fff;color:#000}}
"""

def jsonld(obj): return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "</script>"

def head(p, kind="article"):
    url = BASE + (p["slug"] + "/" if p["slug"] else "")
    title = p["title"]
    img = BASE + "img/" + (p["slug"] or "learn") + "-og.jpg"
    return url, img, f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(p['desc'])}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
<meta name="author" content="Siten Sanghvi">
<meta name="theme-color" content="#05070f">
<meta property="og:type" content="{kind}"><meta property="og:site_name" content="siten.ai · Celestial Atlas">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(p['desc'])}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{img}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{esc(p.get('alt', title))}">
<meta property="article:modified_time" content="{TODAY}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(title)}"><meta name="twitter:description" content="{esc(p['desc'])}"><meta name="twitter:image" content="{img}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='9' fill='%23ffb454'/%3E%3Ccircle cx='22' cy='11' r='5' fill='%23101830'/%3E%3C/svg%3E">
<link rel="stylesheet" href="/atlas/learn/learn.css">
"""

def header_html(cta_hash="", label="Open the 3D atlas ▸"):
    return f"""<a class="skip" href="#main">Skip to content</a>
<header class="top"><a class="brand" href="/atlas/learn/"><b>Celestial Atlas</b> · Learn</a><a class="cta" href="{link_app(cta_hash)}">{esc(label)}</a></header>
"""

def footer_html():
    return f"""<footer><p><a href="/atlas/learn/">All topics</a> · <a href="/atlas/learn/faq/">FAQ</a> · <a href="/atlas/learn/glossary/">Glossary</a> · <a href="/atlas/learn/data-sources-and-accuracy/">Sources &amp; accuracy</a> · <a href="https://github.com/sitens/celestial-atlas">Source code (MIT)</a> · <a href="https://siten.ai/">siten.ai</a></p>
<p>Celestial Atlas v{VERSION} by <a href="https://siten.ai/">Siten Sanghvi</a>. Planet, Moon and eclipse positions: Astronomy Engine; stars: ESA Gaia DR3 and the HYG database; weather: Open-Meteo. Illustrative parts of the simulations are labelled as such.</p></footer>
</body></html>
"""

def graph(p, url, img, faq=None, extra=None):
    g = [
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Celestial Atlas", "item": APP},
            {"@type": "ListItem", "position": 2, "name": "Learn", "item": BASE}] + ([{"@type": "ListItem", "position": 3, "name": p["h1"], "item": url}] if p["slug"] else [])},
        {"@type": "TechArticle" if p["slug"] not in ("", "faq", "glossary") else "CollectionPage", "@id": url + "#article", "headline": p["h1"], "name": p["title"], "description": p["desc"], "url": url, "inLanguage": "en",
         "image": {"@type": "ImageObject", "url": img, "width": 1200, "height": 630}, "datePublished": "2026-10-04", "dateModified": TODAY,
         "author": {"@type": "Person", "name": "Siten Sanghvi", "url": "https://siten.ai/"},
         "publisher": {"@type": "Person", "name": "Siten Sanghvi", "url": "https://siten.ai/"},
         "isPartOf": {"@type": "WebApplication", "name": "Celestial Atlas", "url": APP},
         "mainEntityOfPage": url, "about": [{"@type": "Thing", "name": a} for a in p.get("about", [])], "keywords": ", ".join(p.get("keywords", []))},
    ]
    if faq:
        g.append({"@type": "FAQPage", "@id": url + "#faq", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": text_of(a)}} for q, a in faq]})
    if extra: g += extra
    return {"@context": "https://schema.org", "@graph": g}

def render_page(p):
    url, img, h = head(p)
    faq = p.get("faq", [])
    secs = p["sections"]
    toc = "".join(f'<li><a href="#{s[0]}">{esc(s[1])}</a></li>' for s in secs if s[1])
    body = []
    body.append(f'<main id="main"><article itemscope itemtype="https://schema.org/TechArticle">')
    body.append(f'<p class="crumbs"><a href="{APP}">Celestial Atlas</a> › <a href="/atlas/learn/">Learn</a> › {esc(p["h1"])}</p>')
    body.append(f'<h1 itemprop="headline">{esc(p["h1"])}</h1>')
    body.append(f'<p class="lede">{p["lede"]}</p>')
    nw = sum(words(s[2]) for s in secs) + words(p["lede"])
    body.append(f'<p class="meta">Updated <time datetime="{TODAY}">{datetime.date.fromisoformat(TODAY).strftime("%-d %B %Y") if os.name != "nt" else TODAY}</time> · {max(1, round(nw / 220))} min read · by <a href="https://siten.ai/">Siten Sanghvi</a></p>')
    cta = "".join(f'<a class="cta{" ghost" if i else ""}" href="{link_app(hh)}">{esc(lbl)}</a>' for i, (lbl, hh) in enumerate(p.get("tryit", [("Open in the atlas ▸", "")])))
    body.append(f'<div class="cta-row">{cta}</div>')
    if p.get("image"):
        w, hh_ = p["_size"]
        body.append(f'<figure><img src="/atlas/learn/img/{p["slug"]}.jpg" width="{w}" height="{hh_}" alt="{esc(p.get("alt", p["h1"]))}" fetchpriority="high"><figcaption>{esc(p.get("caption", "A screenshot from Celestial Atlas."))}</figcaption></figure>')
    if p.get("facts"):
        body.append('<aside class="facts" aria-label="Key facts"><h2>Key facts</h2><dl>' + "".join(f"<dt>{esc(k)}</dt><dd>{v}</dd>" for k, v in p["facts"]) + "</dl></aside>")
    if len(secs) > 3:
        body.append(f'<nav class="toc" aria-label="On this page"><b>On this page</b><ol>{toc}</ol></nav>')
    for sid, h2, content in secs:
        body.append(f'<section id="{sid}">' + (f"<h2>{esc(h2)}</h2>" if h2 else "") + content + "</section>")
    if faq:
        body.append('<section id="faq" class="faq"><h2>Frequently asked questions</h2>' + "".join(f"<h3>{esc(q)}</h3>{a}" for q, a in faq) + "</section>")
    if p.get("sources"):
        body.append('<section class="sources" id="sources"><h2>Sources and further reading</h2><ul>' + "".join(f'<li><a href="{u}" rel="noopener">{esc(n)}</a></li>' for n, u in p["sources"]) + "</ul></section>")
    rel = [BY[s] for s in p.get("related", []) if s in BY]
    if rel:
        body.append('<nav class="related" aria-label="Related topics"><h2>Related topics</h2><ul>' + "".join(f'<li><a href="/atlas/learn/{r["slug"]}/">{esc(r["h1"])}</a> — {esc(r["desc"])}</li>' for r in rel) + "</ul></nav>")
    body.append("</article></main>")
    page = h + jsonld(graph(p, url, img, faq)) + "\n</head>\n<body>\n" + header_html(p.get("cta_hash", "")) + "\n".join(body) + "\n" + footer_html()
    return page

HUB = dict(slug="", title="Celestial Atlas — Learn: every feature explained", h1="Learn Celestial Atlas: the solar system and the universe, explained", image="docs/og.png",
           desc="Plain-English guides to everything in Celestial Atlas: planets, eclipses, the Sun's helix, the Milky Way, Gaia stars, Andromeda, Laniakea, the galaxy collision and the life of the Sun.",
           alt="Celestial Atlas: Earth and the Moon in a 3D solar system", keywords=["solar system", "3D solar system", "eclipse simulator", "Milky Way", "Andromeda collision", "life of the Sun"], about=["Solar System", "Milky Way", "Astronomy"])
GLOSS = dict(slug="glossary", title=f"Astronomy glossary: {len(TERMS)} terms used in Celestial Atlas", h1="Astronomy glossary", image="docs/galaxy.png", desc=f"Clear definitions of {len(TERMS)} astronomy terms used in Celestial Atlas: AU, light-year, parsec, umbra, Saros, Gaia, Local Bubble, Laniakea, red giant, white dwarf and more.",
             alt="The Milky Way seen from above in Celestial Atlas", keywords=["astronomy glossary", "astronomy terms", "AU", "parsec", "umbra"], about=["Astronomy"])
FAQP = dict(slug="faq", title="Celestial Atlas FAQ: solar system, eclipses, galaxy collision", h1="Frequently asked questions", image="docs/earth.png", desc="Short, sourced answers to common questions: is the solar system a helix, when will Andromeda collide with us, what happens to Earth when the Sun dies, how accurate is the atlas.",
            alt="Earth, the Moon and your location in Celestial Atlas", keywords=["solar system FAQ", "Andromeda collision when", "does the solar system move in a helix"], about=["Solar System", "Astronomy"])

def render_hub():
    p = HUB; url, img, h = head(p, "website")
    cards = "".join(f'<a class="card" href="/atlas/learn/{q["slug"]}/"><img src="/atlas/learn/img/{q["slug"]}.jpg" width="1200" height="{q["_size"][1]}" alt="{esc(q.get("alt", q["h1"]))}" loading="lazy"><div><b>{esc(q["h1"])}</b><span>{esc(q["desc"])}</span></div></a>' for q in PAGES)
    groups = [("The Solar System", ["solar-system-3d", "time-travel-planet-positions", "solar-and-lunar-eclipses", "earth-and-moon-to-scale", "sky-view-tonight", "weather-and-clouds-for-any-date"]),
              ("Our place in the Galaxy", ["sun-moves-in-a-helix", "milky-way-3d-model", "gaia-stars-near-the-sun"]),
              ("The wider universe", ["andromeda-and-the-local-group", "laniakea-supercluster", "milky-way-andromeda-collision-simulation"]),
              ("Time and the Sun", ["life-cycle-of-the-sun"]),
              ("Using and trusting the atlas", ["how-to-use-celestial-atlas", "data-sources-and-accuracy"])]
    gl = "".join(f'<h2>{esc(t)}</h2><ul>' + "".join(f'<li><a href="/atlas/learn/{s}/"><b>{esc(BY[s]["h1"])}</b></a> — {esc(BY[s]["desc"])}</li>' for s in ss) + "</ul>" for t, ss in groups)
    top_faq = [(q, a) for q, a in FAQ[:6]]
    body = f"""<main id="main"><article>
<p class="crumbs"><a href="{APP}">Celestial Atlas</a> › Learn</p>
<h1>{esc(p["h1"])}</h1>
<p class="lede"><strong>Celestial Atlas</strong> is a free, open-source 3D model of Earth, the solar system and the universe around it. It shows where the planets and Moon really are for any date from 1000 to 3000 CE, simulates solar and lunar eclipses, and zooms out through 100,000 stars, the Milky Way, Andromeda and the Laniakea supercluster. These pages explain what every part of it depicts, how it was calculated and what is real versus illustrative.</p>
<div class="cta-row"><a class="cta" href="{APP}">Open the 3D atlas ▸</a><a class="cta ghost" href="/atlas/learn/how-to-use-celestial-atlas/">How to use it</a><a class="cta ghost" href="https://github.com/sitens/celestial-atlas">Source code</a></div>
<figure><img src="/atlas/learn/img/learn.jpg" width="1200" height="{p["_size"][1]}" alt="{esc(p["alt"])}" fetchpriority="high"><figcaption>The atlas itself lives at <a href="{APP}">siten.ai/atlas</a>; these pages are the reference manual.</figcaption></figure>
<h2>Start here</h2>
<ul><li><strong>New to it?</strong> Read <a href="/atlas/learn/how-to-use-celestial-atlas/">how to use Celestial Atlas</a> (controls, mobile gestures, sharing links, languages).</li><li><strong>Curious about space?</strong> Try <a href="/atlas/learn/sun-moves-in-a-helix/">how the Sun moves through the Galaxy</a> or <a href="/atlas/learn/milky-way-andromeda-collision-simulation/">the Milky Way–Andromeda collision</a>.</li><li><strong>Want the facts?</strong> See the <a href="/atlas/learn/faq/">FAQ</a>, the <a href="/atlas/learn/glossary/">glossary</a> and <a href="/atlas/learn/data-sources-and-accuracy/">data sources and accuracy</a>.</li></ul>
{gl}
<h2>All topics</h2><div class="cards">{cards}</div>
<section class="faq" id="faq"><h2>Quick answers</h2>{"".join(f"<h3>{esc(q)}</h3>{a}" for q, a in top_faq)}<p><a href="/atlas/learn/faq/">More questions and answers ▸</a></p></section>
</article></main>"""
    extra = [{"@type": "ItemList", "name": "Celestial Atlas topics", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": q["h1"], "url": BASE + q["slug"] + "/"} for i, q in enumerate(PAGES)]}]
    g = graph(dict(p, slug=""), url, img, top_faq, extra)
    g["@graph"].append({"@type": "WebSite", "name": "Celestial Atlas", "url": APP, "inLanguage": ["en", "es", "hi"]})
    return h + jsonld(g) + "\n</head>\n<body>\n" + header_html() + body + "\n" + footer_html()

def render_glossary():
    p = GLOSS; url, img, h = head(p, "article")
    dl = "".join(f'<dt id="{re.sub("[^a-z0-9]+", "-", t.lower()).strip("-")}">{esc(t)}</dt><dd>{d}</dd>' for t, d in TERMS)
    body = f"""<main id="main"><article><p class="crumbs"><a href="{APP}">Celestial Atlas</a> › <a href="/atlas/learn/">Learn</a> › Glossary</p>
<h1>{esc(p["h1"])}</h1><p class="lede">{len(TERMS)} terms used in Celestial Atlas, defined in one or two sentences each. Terms link to the pages where they appear in context.</p>
<div class="cta-row"><a class="cta" href="{APP}">Open the 3D atlas ▸</a></div><dl class="gloss">{dl}</dl></article></main>"""
    extra = [{"@type": "DefinedTermSet", "name": "Celestial Atlas astronomy glossary", "url": url, "hasDefinedTerm": [{"@type": "DefinedTerm", "name": t, "description": text_of(d), "inDefinedTermSet": url, "url": url + "#" + re.sub("[^a-z0-9]+", "-", t.lower()).strip("-")} for t, d in TERMS]}]
    return h + jsonld(graph(p, url, img, None, extra)) + "\n</head>\n<body>\n" + header_html() + body + "\n" + footer_html()

def render_faq():
    p = FAQP; url, img, h = head(p, "article")
    qa = "".join(f'<h3 id="q{i + 1}">{esc(q)}</h3>{a}' for i, (q, a) in enumerate(FAQ))
    body = f"""<main id="main"><article><p class="crumbs"><a href="{APP}">Celestial Atlas</a> › <a href="/atlas/learn/">Learn</a> › FAQ</p>
<h1>{esc(p["h1"])}</h1><p class="lede">{len(FAQ)} short, sourced answers about the solar system, the Galaxy and how Celestial Atlas works. Each links to the full explanation.</p>
<div class="cta-row"><a class="cta" href="{APP}">Open the 3D atlas ▸</a></div><section class="faq">{qa}</section></article></main>"""
    return h + jsonld(graph(p, url, img, FAQ)) + "\n</head>\n<body>\n" + header_html() + body + "\n" + footer_html()

# ---------------------------------------------------------------- write
def write(rel, s):
    path = os.path.join(OUT, rel); os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w", encoding="utf-8", newline="\n").write(s)

def main():
    os.makedirs(OUT, exist_ok=True)
    from learn.meta import META
    for p in PAGES + [HUB, GLOSS, FAQP]:
        if p["slug"] in META: p["title"], p["desc"] = (x.replace("{n}", str(len(TERMS))) for x in META[p["slug"]])
    # sizes first (images)
    for p in PAGES + [HUB, GLOSS, FAQP]: p.setdefault("_size", (1200, 630))
    make_images()
    write("learn.css", CSS)
    write("index.html", render_hub())
    for p in PAGES: write(p["slug"] + "/index.html", render_page(p))
    write("glossary/index.html", render_glossary())
    write("faq/index.html", render_faq())
    # llms-full.txt: all pages as plain text for AI assistants
    parts = ["# Celestial Atlas — full documentation (plain text)\n\nSource: https://siten.ai/atlas/learn/ · App: https://siten.ai/atlas/ · License: MIT · Author: Siten Sanghvi\n"]
    for p in PAGES:
        faq = "".join(f"\n### {q}\n{text_of(a)}\n" for q, a in p.get("faq", []))
        facts = "\n".join(f"- {k}: {text_of(v)}" for k, v in p.get("facts", []))
        parts.append(f"\n\n---\n\n# {p['h1']}\nURL: {BASE}{p['slug']}/\n\n{text_of(p['lede'])}\n\n{facts}\n" + "".join(f"\n## {s[1]}\n{text_of(s[2])}\n" for s in p["sections"]) + (f"\n## FAQ{faq}" if faq else ""))
    parts.append("\n\n---\n\n# Frequently asked questions\nURL: " + BASE + "faq/\n" + "".join(f"\n### {q}\n{text_of(a)}\n" for q, a in FAQ))
    parts.append("\n\n---\n\n# Glossary\nURL: " + BASE + "glossary/\n" + "".join(f"\n- **{t}**: {text_of(d)}" for t, d in TERMS) + "\n")
    write("llms-full.txt", "".join(parts))
    # sitemap fragment (merged into the main sitemap by scripts/publish_learn.py)
    urls = [(BASE, "learn")] + [(BASE + p["slug"] + "/", p["slug"]) for p in PAGES] + [(BASE + "glossary/", "glossary"), (BASE + "faq/", "faq")]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">']
    for u, slug in urls:
        sm.append(f"  <url><loc>{u}</loc><lastmod>{TODAY}</lastmod><changefreq>monthly</changefreq><priority>{0.8 if slug in ('learn', 'faq') else 0.7}</priority><image:image><image:loc>{BASE}img/{slug}.jpg</image:loc></image:image></url>")
    sm.append("</urlset>")
    write("learn-sitemap.xml", "\n".join(sm) + "\n")
    tw = sum(words(s[2]) for p in PAGES for s in p["sections"])
    print(f"built {len(PAGES) + 3} pages, ~{tw} words of body text -> {OUT}")

if __name__ == "__main__":
    main()
