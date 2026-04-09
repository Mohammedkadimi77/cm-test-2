#!/usr/bin/env python3
"""
carousel_to_png.py — Exporte chaque slide d'un carousel HTML en PNG pixel-perfect.

Utilise Playwright + Chromium (même moteur que CloudConvert) :
  ✔ flex/grid gap:      supporté nativement
  ✔ backdrop-filter:    supporté nativement
  ✔ CSS grid moderne:   supporté nativement
  ✔ CSS custom props:   supporté nativement
  ✔ SVG, filters, blur: supportés nativement
  ✔ Polices Google Fonts embarquées en base64 (pas de CDN requis)
  ✔ Logo et images externes : --logo pour remplacer les URLs bloquées

Installation :
  pip install playwright beautifulsoup4
  playwright install chromium
  # Polices (une fois) :
  npm install --prefix ~/.carousel_fonts @fontsource/poppins @fontsource/inter

Usage :
  python carousel_to_png.py carousel.html
  python carousel_to_png.py carousel.html --logo logo.png -o exports/
  python carousel_to_png.py carousel.html --selector .slide --width 1080 --height 1350
  python carousel_to_png.py carousel.html --prefix post_ --timeout 10000
"""

import argparse
import base64
import mimetypes
import os
import re
import sys
import tempfile
import urllib.request
from pathlib import Path

try:
    from bs4 import BeautifulSoup
except ImportError:
    sys.exit("Erreur : pip install beautifulsoup4")

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sys.exit("Erreur : pip install playwright && playwright install chromium")


# ─────────────────────────────────────────────────────────────────────────────
# Polices — embedding @fontsource local
# ─────────────────────────────────────────────────────────────────────────────

FONTSOURCE_SEARCH_DIRS = [
    Path(os.environ.get("HOME", "/root")) / ".carousel_fonts" / "node_modules",
    Path("/tmp/fontpkg/node_modules"),
    Path("/usr/share/fonts/truetype/google-fonts"),
]

WEIGHT_NAME = {
    100: "Thin", 200: "ExtraLight", 300: "Light", 400: "Regular",
    500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold", 900: "Black",
}


def _b64(path: Path) -> str:
    return base64.b64encode(path.read_bytes()).decode()


def find_fontsource_dir(pkg: str) -> Path | None:
    for base in FONTSOURCE_SEARCH_DIRS:
        candidate = base / f"@fontsource/{pkg}" / "files"
        if candidate.exists():
            return candidate
    return None


def build_font_css(families_weights: dict) -> str:
    parts = []
    for family, weights in families_weights.items():
        pkg = family.lower()
        files_dir = find_fontsource_dir(pkg)

        if files_dir:
            for w in weights:
                for variant in [
                    f"{pkg}-latin-{w}-normal.woff2",
                    f"{pkg}-{w}-normal.woff2",
                    f"{pkg}-latin-{w}-normal.woff",
                ]:
                    fp = files_dir / variant
                    if fp.exists():
                        fmt = "woff2" if variant.endswith("woff2") else "woff"
                        mime = "font/woff2" if fmt == "woff2" else "font/woff"
                        b64 = _b64(fp)
                        parts.append(
                            f"@font-face{{font-family:'{family}';font-weight:{w};"
                            f"font-display:block;"
                            f"src:url('data:{mime};base64,{b64}') format('{fmt}');}}"
                        )
                        break
                else:
                    print(f"    ⚠ Poids {w} manquant pour {family}")
        else:
            # Fallback polices TTF système
            sys_dir = Path("/usr/share/fonts/truetype/google-fonts")
            found = False
            for w in weights:
                ttf = sys_dir / f"{family}-{WEIGHT_NAME.get(w, 'Regular')}.ttf"
                if ttf.exists():
                    b64 = _b64(ttf)
                    parts.append(
                        f"@font-face{{font-family:'{family}';font-weight:{w};"
                        f"font-display:block;"
                        f"src:url('data:font/ttf;base64,{b64}') format('truetype');}}"
                    )
                    found = True
            if not found:
                print(f"  ⚠ Polices {family} introuvables.")
                print(f"    → npm install --prefix ~/.carousel_fonts @fontsource/{pkg}")
    return "\n".join(parts)


def extract_google_fonts(html: str) -> dict:
    result = {}
    for m in re.finditer(r'fonts\.googleapis\.com/css[^"\' ]*', html):
        fm = re.search(r'family=([^&"\']+)', m.group(0))
        if not fm:
            continue
        for spec in fm.group(1).split("|"):
            parts = re.split(r":|%3A", spec.split("?")[0])
            fam = parts[0].replace("+", " ").strip()
            fam = re.split(r"&|%26", fam)[0].strip()
            weights = [400]
            if len(parts) > 1:
                nums = re.findall(r"\d{3}", parts[1])
                if nums:
                    weights = sorted(int(n) for n in nums if 100 <= int(n) <= 900)
            if fam:
                result[fam] = sorted(set(result.get(fam, []) + weights))
    return result


# ─────────────────────────────────────────────────────────────────────────────
# Images externes — embedding base64
# ─────────────────────────────────────────────────────────────────────────────

def try_fetch(url: str, timeout: int = 8) -> bytes | None:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            if r.status == 200:
                return r.read()
    except Exception:
        pass
    return None


def embed_images(soup: BeautifulSoup, logo_file: str | None = None) -> int:
    """
    Remplace les src= d'images externes par des data URI.
    Si logo_file est fourni, remplace TOUTES les <img> par le logo local.
    Retourne le nombre d'images embarquées.
    """
    count = 0

    # Logo local → remplace toutes les img (ou seulement les img qui pointent vers une URL distante)
    if logo_file:
        logo_path = Path(logo_file)
        if not logo_path.exists():
            print(f"  ⚠ Logo introuvable : {logo_file}")
        else:
            mime = mimetypes.guess_type(str(logo_path))[0] or "image/png"
            b64 = _b64(logo_path)
            data_uri = f"data:{mime};base64,{b64}"
            for img in soup.find_all("img"):
                src = img.get("src", "")
                if src.startswith("http"):
                    img["src"] = data_uri
                    count += 1
            if count:
                print(f"  ✔ Logo embarqué ({logo_path.name}) → {count} image(s) remplacée(s)")
            return count

    # Pas de logo fourni → tente de télécharger les images externes
    for img in soup.find_all("img"):
        src = img.get("src", "")
        if not src.startswith("http"):
            continue
        print(f"  ↓ Téléchargement : {src[:70]}…", end="", flush=True)
        data = try_fetch(src)
        if data:
            mime = mimetypes.guess_type(src)[0] or "image/png"
            b64 = base64.b64encode(data).decode()
            img["src"] = f"data:{mime};base64,{b64}"
            print(f" ✔ ({len(data)//1024} KB)")
            count += 1
        else:
            print(" ✗ (inaccessible)")

    return count


# ─────────────────────────────────────────────────────────────────────────────
# Détection des slides
# ─────────────────────────────────────────────────────────────────────────────

CONTAINER_CANDIDATES = [".wrap", ".slide", ".card", "section", "article"]


def detect_slides(soup: BeautifulSoup, selector: str | None = None):
    if selector:
        cls = selector.lstrip(".") if selector.startswith(".") else None
        items = soup.find_all(class_=cls) if cls else soup.find_all(selector)
        if not items:
            sys.exit(f"Aucun élément trouvé pour '{selector}'")
        return selector, items
    for sel in CONTAINER_CANDIDATES:
        cls = sel.lstrip(".")
        items = soup.find_all(class_=cls)
        if len(items) >= 2:
            return sel, items
    items = soup.body.find_all(recursive=False) if soup.body else []
    if len(items) >= 2:
        return "body > *", items
    sys.exit("Impossible de détecter les slides. Utilisez --selector.")


def detect_dimensions(html: str) -> tuple[int | None, int | None]:
    for m in re.finditer(r"\.s\b[^{]*\{([^}]*)\}", html, re.DOTALL):
        block = m.group(1)
        w = re.search(r"width\s*:\s*(\d+)px", block)
        h = re.search(r"height\s*:\s*(\d+)px", block)
        if w and h:
            return int(w.group(1)), int(h.group(1))
    return None, None


def slide_label(el, index: int) -> str:
    for attr in ("data-n", "data-title", "data-label", "title", "id"):
        val = el.get(attr, "").strip()
        if val:
            clean = re.sub(r"[^\w\s-]", "", val)
            clean = re.sub(r"\s+", "_", clean).strip("_")
            return f"{index:02d}_{clean}"
    return f"slide_{index:02d}"


# ─────────────────────────────────────────────────────────────────────────────
# Prétraitement HTML
# ─────────────────────────────────────────────────────────────────────────────

RESET_CSS = """
html, body {
  margin: 0 !important;
  padding: 0 !important;
  background: transparent !important;
  display: block !important;
  overflow: visible !important;
}
.wrap::before, [data-n]::before,
[data-slide]::before, .slide-label {
  display: none !important;
  content: none !important;
}
"""


def preprocess(html: str, font_css: str, soup: BeautifulSoup) -> str:
    # Supprimer les <link> Google Fonts
    for tag in soup.find_all("link", href=re.compile(r"fonts\.googleapis\.com")):
        tag.decompose()
    # Injecter fonts + reset CSS
    style = soup.new_tag("style")
    style.string = font_css + "\n" + RESET_CSS
    head = soup.find("head") or soup
    head.insert(0, style)
    return str(soup)


# ─────────────────────────────────────────────────────────────────────────────
# Capture Playwright
# ─────────────────────────────────────────────────────────────────────────────

ISOLATE_JS = """
(index) => {{
    document.querySelectorAll('{selector}').forEach((el, j) => {{
        el.style.display = j === index ? '' : 'none';
    }});
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.body.style.gap = '0';
}}
"""


def capture_all(
    processed_html: str,
    selector: str,
    slides: list,
    out_dir: Path,
    width: int,
    height: int,
    prefix: str,
    timeout: int,
    quiet: bool,
) -> tuple[int, int]:
    success, failed = 0, 0
    js = ISOLATE_JS.format(selector=selector)

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox", "--disable-setuid-sandbox"])

        for i, slide_el in enumerate(slides):
            label = slide_label(slide_el, i + 1)
            out_png = out_dir / f"{prefix}{label}.png"

            if not quiet:
                print(f"  [{i+1:02d}/{len(slides)}] {label} … ", end="", flush=True)

            try:
                page = browser.new_page(viewport={"width": width, "height": height})
                # Charger le HTML depuis une data URI (pas de réseau requis)
                page.set_content(processed_html, wait_until="networkidle", timeout=timeout)
                # Isoler le slide
                page.evaluate(js, i)
                # Attendre que le layout soit stable
                page.wait_for_timeout(200)
                # Screenshot clip exact
                page.screenshot(
                    path=str(out_png),
                    clip={"x": 0, "y": 0, "width": width, "height": height},
                    full_page=False,
                )
                page.close()

                kb = out_png.stat().st_size // 1024
                if not quiet:
                    print(f"✅ ({kb} KB)")
                success += 1

            except Exception as e:
                if not quiet:
                    print(f"❌ {e}")
                failed += 1

        browser.close()

    return success, failed


# ─────────────────────────────────────────────────────────────────────────────
# Main
# ─────────────────────────────────────────────────────────────────────────────

def run(args: argparse.Namespace):
    src = Path(args.source).resolve()
    if not src.exists():
        sys.exit(f"Fichier introuvable : {src}")

    html_text = src.read_text(encoding="utf-8", errors="replace")
    soup = BeautifulSoup(html_text, "html.parser")

    # Détection slides
    selector, slides = detect_slides(soup, args.selector)
    print(f"✔  Sélecteur : {selector!r}  ({len(slides)} slides)")

    # Dimensions
    auto_w, auto_h = detect_dimensions(html_text)
    width  = args.width  or auto_w or 1080
    height = args.height or auto_h or 1350
    print(f"✔  Dimensions : {width}×{height} px")

    # Polices
    print("✔  Polices Google Fonts…")
    families = extract_google_fonts(html_text)
    font_css = build_font_css(families) if families else ""

    # Images / Logo
    print("✔  Images externes…")
    embed_images(soup, logo_file=args.logo)

    # Prétraitement
    processed_html = preprocess(html_text, font_css, soup)

    # Dossier de sortie
    out_dir = Path(args.output) if args.output else src.parent / f"{src.stem}_slides"
    out_dir.mkdir(parents=True, exist_ok=True)
    print(f"✔  Dossier : {out_dir}/\n")

    # Export
    success, failed = capture_all(
        processed_html=processed_html,
        selector=selector,
        slides=slides,
        out_dir=out_dir,
        width=width,
        height=height,
        prefix=args.prefix,
        timeout=args.timeout,
        quiet=args.quiet,
    )

    print(f"\n{'─'*50}")
    print(f"✅  {success} slide(s) exportée(s) → {out_dir}/")
    if failed:
        print(f"⚠   {failed} slide(s) en échec.")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Exporte chaque slide d'un carousel HTML en PNG (Playwright/Chromium).",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__,
    )
    parser.add_argument("source",  help="Fichier HTML du carousel")
    parser.add_argument("-o", "--output",  default=None,  help="Dossier de sortie")
    parser.add_argument("--logo",          default=None,  help="Fichier logo local (PNG/SVG/WebP) à embarquer")
    parser.add_argument("--selector",      default=None,  help="Sélecteur CSS des slides (auto-détecté si absent)")
    parser.add_argument("--width",  type=int, default=None, help="Largeur en px (auto-détectée)")
    parser.add_argument("--height", type=int, default=None, help="Hauteur en px (auto-détectée)")
    parser.add_argument("--timeout", type=int, default=15000, help="Timeout Playwright en ms (défaut : 15000)")
    parser.add_argument("--prefix", default="", help="Préfixe pour les noms de fichiers")
    parser.add_argument("--quiet", action="store_true", help="Mode silencieux")
    return parser.parse_args()


if __name__ == "__main__":
    run(parse_args())
