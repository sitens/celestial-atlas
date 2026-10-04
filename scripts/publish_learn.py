"""Publish the app + docs into the siten-ai repo: python scripts/publish_learn.py
1. builds /atlas/learn into ../siten-ai/site/public/atlas/learn (build_learn.py)
2. copies site/index.html -> public/atlas/index.html
3. merges learn-sitemap.xml <url> entries (with image tags) into public/sitemap.xml and bumps the /atlas/ lastmod
"""
import os, re, shutil, subprocess, sys, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PUB = os.path.normpath(os.path.join(ROOT, "..", "siten-ai", "site", "public"))
LEARN = os.path.join(PUB, "atlas", "learn")
TODAY = datetime.date.today().isoformat()

if os.path.isdir(LEARN): shutil.rmtree(LEARN)
subprocess.check_call([sys.executable, os.path.join(HERE, "build_learn.py"), LEARN])
shutil.copy(os.path.join(ROOT, "site", "index.html"), os.path.join(PUB, "atlas", "index.html"))

frag = open(os.path.join(LEARN, "learn-sitemap.xml"), encoding="utf-8").read()
entries = re.findall(r"  <url>.*?</url>", frag, re.S)
sm_path = os.path.join(PUB, "sitemap.xml")
sm = open(sm_path, encoding="utf-8").read()
nl = "\r\n" if "\r\n" in sm else "\n"
sm = sm.replace("\r\n", "\n")
sm = re.sub(r"\s*<url>\s*<loc>https://siten\.ai/atlas/learn/[^<]*</loc>.*?</url>", "", sm, flags=re.S)
sm = re.sub(r"(<loc>https://siten\.ai/atlas/</loc>.*?<lastmod>)[^<]*(</lastmod>)", r"\g<1>" + TODAY + r"\2", sm, count=1, flags=re.S)
if "xmlns:image" not in sm:
    sm = sm.replace('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">')
m = re.search(r"<url>\s*<loc>https://siten\.ai/atlas/</loc>.*?</url>", sm, re.S)
sm = sm[:m.end()] + "\n" + "\n".join(entries) + sm[m.end():]
open(sm_path, "w", encoding="utf-8", newline="").write(sm.replace("\n", nl))
os.remove(os.path.join(LEARN, "learn-sitemap.xml"))  # merged into the site sitemap
print("published:", LEARN, "|", len(entries), "sitemap entries merged")
