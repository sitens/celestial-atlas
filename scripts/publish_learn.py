"""Publish the app + docs into the siten-ai repo: python scripts/publish_learn.py
1. builds /atlas/learn into ../siten-ai/site/public/atlas/learn (build_learn.py)
2. copies site/index.html and site/narration/ -> public/atlas/
3. merges learn-sitemap.xml <url> entries (with image tags) into public/sitemap.xml and bumps the /atlas/ lastmod
"""
import os, re, shutil, subprocess, sys, datetime, json

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PUB = os.path.normpath(os.path.join(ROOT, "..", "siten-ai", "site", "public"))
LEARN = os.path.join(PUB, "atlas", "learn")
TODAY = datetime.date.today().isoformat()

if os.path.isdir(LEARN): shutil.rmtree(LEARN)
subprocess.check_call([sys.executable, os.path.join(HERE, "build_learn.py"), LEARN])
shutil.copy(os.path.join(ROOT, "site", "index.html"), os.path.join(PUB, "atlas", "index.html"))
NARRATION_SRC = os.path.join(ROOT, "site", "narration")
NARRATION_DEST = os.path.join(PUB, "atlas", "narration")
with open(os.path.join(NARRATION_SRC, "manifest.json"), encoding="utf-8") as f:
    manifest = json.load(f)
for pack in manifest["languages"].values():
    for chapter in pack["chapters"].values():
        source = os.path.join(ROOT, "site", chapter["url"].replace("/", os.sep))
        if not os.path.isfile(source) or os.path.getsize(source) == 0:
            raise RuntimeError("Missing or empty narration asset: " + source)
with open(os.path.join(HERE, "story_content.json"), encoding="utf-8") as f:
    for clip in json.load(f)["clips"]:  # kid-mode story clips must all exist before deploy
        source = os.path.join(NARRATION_SRC, "en", "story", clip + ".mp3")
        if not os.path.isfile(source) or os.path.getsize(source) == 0:
            raise RuntimeError("Missing or empty story clip: " + source)
shutil.copytree(NARRATION_SRC, NARRATION_DEST, dirs_exist_ok=True)
print("published: atlas/index.html +", NARRATION_DEST)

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
