"""Fetch young hot stars (OB/early-A, absolute G < 0) at 100-650 pc from ESA Gaia DR3 for the Gould Belt layer.
The absolute-magnitude cut is applied client-side (the archive's LOG10 query is slow); the server cuts on apparent G < 9.8."""
import urllib.request, urllib.parse, urllib.error, time, math, csv, io
q = ("SELECT TOP 150000 l, b, parallax, phot_g_mean_mag AS g, bp_rp AS c FROM gaiadr3.gaia_source "
     "WHERE parallax BETWEEN 1.5 AND 10 AND parallax_over_error > 10 AND bp_rp < 0.25 AND phot_g_mean_mag < 9.8")
data = urllib.parse.urlencode({"REQUEST": "doQuery", "LANG": "ADQL", "FORMAT": "csv", "MAXREC": "150000", "QUERY": q}).encode()
t = time.time()
try:
    r = urllib.request.urlopen(urllib.request.Request("https://gea.esac.esa.int/tap-server/tap/sync", data=data), timeout=900)
except urllib.error.HTTPError as e:
    print("HTTP", e.code, e.read()[:300]); raise SystemExit(1)
rows = list(csv.reader(io.StringIO(r.read().decode())))
out = [rows[0]]
for row in rows[1:]:
    try:
        plx, g = float(row[2]), float(row[3])
    except ValueError:
        continue
    if g + 5 * math.log10(plx) - 10 < 0.0:
        out.append(row)
with open("data/raw/gaia_ob.csv", "w", newline="") as f:
    csv.writer(f, lineterminator="\n").writerows(out)
print(len(rows) - 1, "downloaded;", len(out) - 1, "kept (M_G < 0);", round(time.time() - t), "s")
