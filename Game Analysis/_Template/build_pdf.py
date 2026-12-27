"""Turn a game's analysis.html into a PDF, plus page previews for checking.

Usage: python build_pdf.py "<game folder>" "<output name>.pdf" [preview folder]
Needs Chrome or Edge. Previews need PyMuPDF (pip install pymupdf).
"""
import pathlib, subprocess, sys, tempfile

game = pathlib.Path(sys.argv[1]).resolve()
out = game / sys.argv[2]
browsers = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]
exe = next(b for b in browsers if pathlib.Path(b).exists())
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
    subprocess.run(
        [exe, "--headless=new", "--disable-gpu", f"--user-data-dir={profile}",
         "--no-pdf-header-footer", f"--print-to-pdf={out}", (game / "analysis.html").as_uri()],
        check=True, timeout=60, capture_output=True)
print(out, out.stat().st_size // 1024, "KB")

if len(sys.argv) > 3:
    import fitz
    folder = pathlib.Path(sys.argv[3]); folder.mkdir(parents=True, exist_ok=True)
    doc = fitz.open(out)
    for i, page in enumerate(doc, 1):
        page.get_pixmap(dpi=100).save(folder / f"p{i:02}.png")
    print(len(doc), "pages")
