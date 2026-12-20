#!/usr/bin/env python3
"""
Extract transparent medieval UI sprites from the 3 generated UI sprite sheets.
Uses border flood-fill + edge magenta despill so interior purples/reds are preserved.
"""
import os
from collections import deque
from PIL import Image

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEN_DIR = os.path.join(BASE_DIR, "Resources", "generated", "ui")
OUT_DIR = os.path.join(BASE_DIR, "Resources", "sprites", "ui")
os.makedirs(GEN_DIR, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)

ARTIFACT_DIR = "/Users/admin/.gemini/antigravity/brain/77828cfe-29d8-4239-ae3d-eb260018f9ef"

SHEETS = [
    {
        "src": os.path.join(ARTIFACT_DIR, "ui_panels_sheet_1797794776721.jpg"),
        "dest_sheet": os.path.join(GEN_DIR, "ui_panels_sheet.png"),
        "rows": 2,
        "cols": 3,
        "names": [
            ["panel-wood", "panel-parchment", "banner-ribbon"],
            ["card-wood", "card-stone", "bar-plank"],
        ],
    },
    {
        "src": os.path.join(ARTIFACT_DIR, "ui_controls_sheet_1797794775815.jpg"),
        "dest_sheet": os.path.join(GEN_DIR, "ui_controls_sheet.png"),
        "rows": 3,
        "cols": 3,
        "names": [
            ["btn-gold", "btn-wood", "btn-green"],
            ["btn-blue", "btn-red", "btn-mini"],
            ["pill-wood", "bar-track", "bar-fill-green"],
        ],
    },
    {
        "src": os.path.join(ARTIFACT_DIR, "ui_icons_sheet_1797794778422.jpg"),
        "dest_sheet": os.path.join(GEN_DIR, "ui_icons_sheet.png"),
        "rows": 3,
        "cols": 4,
        "names": [
            ["icon-crown", "icon-swords", "icon-backpack", "icon-flame"],
            ["icon-potion", "icon-coin", "icon-star", "icon-heart"],
            ["icon-shield", "icon-sound", "icon-restart", "icon-skull"],
        ],
    },
]


def is_magenta_bg(r, g, b, tol=85):
    # Pure magenta is (255, 0, 255). Allow JPEG compression tolerance.
    return (255 - r) + g + (255 - b) < tol * 2 and r > 150 and b > 150 and g < 110


def remove_magenta_floodfill(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    visited = [[False] * w for _ in range(h)]
    q = deque()

    # Seed from all 4 edges of the cell
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, a = px[x, y]
            if is_magenta_bg(r, g, b):
                visited[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not visited[y][x]:
                r, g, b, a = px[x, y]
                if is_magenta_bg(r, g, b):
                    visited[y][x] = True
                    q.append((x, y))

    # Flood fill exterior magenta
    while q:
        cx, cy = q.popleft()
        px[cx, cy] = (0, 0, 0, 0)
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                r, g, b, a = px[nx, ny]
                if is_magenta_bg(r, g, b):
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # Soft despill / anti-alias pass on 1-2px border adjacent to transparent pixels
    for _ in range(2):
        edge_updates = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                # Check if adjacent to transparent
                has_trans = (
                    px[x - 1, y][3] == 0
                    or px[x + 1, y][3] == 0
                    or px[x, y - 1][3] == 0
                    or px[x, y + 1][3] == 0
                )
                if has_trans:
                    # Magenta dominance: both R and B much higher than G
                    mag = min(r, b) - g
                    if mag > 90:
                        edge_updates.append((x, y, (0, 0, 0, 0)))
                    elif mag > 35:
                        # Despill magenta fringe into dark outline
                        scale = max(0.0, 1.0 - (mag - 35) / 65.0)
                        nr = int(min(r, g + 25))
                        nb = int(min(b, g + 25))
                        na = int(a * scale)
                        edge_updates.append((x, y, (nr, g, nb, na)))
        for x, y, val in edge_updates:
            px[x, y] = val

    return rgba


def trim_alpha(img: Image.Image, pad=2) -> Image.Image:
    bbox = img.getbbox()
    if not bbox:
        return img
    x0, y0, x1, y1 = bbox
    w, h = img.size
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(w, x1 + pad)
    y1 = min(h, y1 + pad)
    return img.crop((x0, y0, x1, y1))


def main():
    for sheet in SHEETS:
        im = Image.open(sheet["src"]).convert("RGB")
        im.save(sheet["dest_sheet"], "PNG")
        w, h = im.size
        cw = w / sheet["cols"]
        ch = h / sheet["rows"]
        print(f"Processing {os.path.basename(sheet['dest_sheet'])} ({w}x{h})...")

        for r in range(sheet["rows"]):
            for c in range(sheet["cols"]):
                name = sheet["names"][r][c]
                box = (int(c * cw), int(r * ch), int((c + 1) * cw), int((r + 1) * ch))
                cell = im.crop(box)
                cleaned = remove_magenta_floodfill(cell)
                trimmed = trim_alpha(cleaned, pad=2)
                out_path = os.path.join(OUT_DIR, f"{name}.png")
                trimmed.save(out_path, "PNG")
                print(f"  -> {name}.png ({trimmed.size[0]}x{trimmed.size[1]})")


if __name__ == "__main__":
    main()
