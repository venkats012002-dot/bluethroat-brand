# Packs the UI fonts and the sample image into assets.js, so index.html works opened straight from disk
# (a file:// page can't read pixels from a file:// image, but it can from a data URL).
import base64, json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
fonts = pathlib.Path.home() / "bluethroat-map/fonts/site"
def data(p, mime): return f"data:{mime};base64," + base64.b64encode(p.read_bytes()).decode()
assets = {
    "geist": data(fonts / "GeistMono-Latin.woff2", "font/woff2"),
    "serif": data(fonts / "InstrumentSerif-Latin.woff2", "font/woff2"),
    "sample": data(root / "sample.jpg", "image/jpeg"),
}
(root / "assets.js").write_text("window.ASSETS = " + json.dumps(assets) + ";\n")
print("assets.js", round((root / "assets.js").stat().st_size / 1024), "KB")
