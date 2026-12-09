"""Inline css/js/images into one HTML file (used for local preview)."""
import base64, os, re, sys
root = os.path.join(os.path.dirname(__file__), "..")
html = open(f"{root}/index.html").read()
html = html.replace('<link rel="stylesheet" href="style.css?v=3">', "<style>" + open(f"{root}/style.css").read() + "</style>")
for js in ("config.js", "game.js"):
    src = open(f"{root}/{js}").read()
    if js == "game.js":
        for f in os.listdir(f"{root}/assets"):
            b = base64.b64encode(open(f"{root}/assets/{f}", "rb").read()).decode()
            src = src.replace("`assets/${n}.png`", "(window.__A[n])")
            html = html.replace("</head>", f"<script>window.__A=window.__A||{{}};window.__A['{f[:-4]}']='data:image/png;base64,{b}'</script>\n</head>", 1)
    html = html.replace(f'<script src="{js}?v=3"></script>', "<script>" + src + "</script>")
out = sys.argv[1] if len(sys.argv) > 1 else f"{root}/preview.html"
open(out, "w").write(html); print(out, len(html))
