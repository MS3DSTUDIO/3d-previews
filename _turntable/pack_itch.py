"""Package one turntable folder as a self-contained zip for itch.io (HTML project).
usage: python3 _turntable/pack_itch.py cafelithic-booth  ->  cafelithic-booth_itch.zip
"""
import sys, os, zipfile

proj = sys.argv[1].rstrip("/")
root = os.path.dirname(os.path.abspath(__file__))
out = proj + "_itch.zip"
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for dp, _, files in os.walk(proj):
        for fn in files:
            if fn.endswith((".md", ".zip")):
                continue
            p = os.path.join(dp, fn)
            arc = os.path.relpath(p, proj)
            if arc == "index.html":
                html = open(p, encoding="utf-8").read().replace("../_turntable/", "_turntable/")
                z.writestr(arc, html)
            else:
                z.write(p, arc, compress_type=zipfile.ZIP_STORED if fn.lower().endswith((".jpg", ".webp", ".png")) else zipfile.ZIP_DEFLATED)
    for dp, _, files in os.walk(root):
        for fn in files:
            if fn.endswith((".py", ".md")):
                continue
            p = os.path.join(dp, fn)
            z.write(p, "_turntable/" + os.path.relpath(p, root))
print("wrote", out, os.path.getsize(out) // 1024, "KB")
