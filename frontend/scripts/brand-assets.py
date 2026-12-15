"""Logos et icônes de chaque application (textile, apparel, motos) à partir des logos fournis.

Source : ../assets/LOGO <NOM>.jpeg (fond blanc). Sortie : public/brand/<profil>/
- logo.webp : logo de l'écran de connexion (360 px de haut, 2x l'affichage) ;
- icon-192.png, icon-512.png : icône du téléphone (logo sur carré blanc) ;
- maskable-512.png : même icône, logo dans la zone sûre (80 %) pour les icônes découpées ;
- apple-touch-icon.png : 180 px (iPhone).
Usage : python scripts/brand-assets.py   (depuis frontend/). Échoue si un logo manque.
"""
from pathlib import Path
import sys

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCES = {
    "textile": "LOGO TEXTILE.jpeg",
    "apparel": "LOGO PRET A PORTER.jpeg",
    "motos": "LOGO MOTOS.jpeg",
}
WHITE = (255, 255, 255)


def square(img: Image.Image, fill: float) -> Image.Image:
    """Logo centré sur un carré blanc, occupant `fill` du côté."""
    side = max(img.size)
    canvas = Image.new("RGB", (round(side / fill),) * 2, WHITE)
    scaled = img.copy()
    scaled.thumbnail((round(side), round(side)), Image.LANCZOS)
    canvas.paste(scaled, ((canvas.width - scaled.width) // 2, (canvas.height - scaled.height) // 2))
    return canvas


def main() -> None:
    for code, name in SOURCES.items():
        src = ROOT.parent / "assets" / name
        if not src.is_file():
            sys.exit(f"Logo introuvable : {src}")
        logo = Image.open(src).convert("RGB")
        out = ROOT / "public" / "brand" / code
        out.mkdir(parents=True, exist_ok=True)
        login = logo.copy()
        login.thumbnail((10_000, 360), Image.LANCZOS)
        login.save(out / "logo.webp", "WEBP", quality=82, method=6)
        icon = square(logo, 0.96)
        for size, file in ((512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png")):
            icon.resize((size, size), Image.LANCZOS).save(out / file, optimize=True)
        square(logo, 0.8).resize((512, 512), Image.LANCZOS).save(out / "maskable-512.png", optimize=True)
        print(code, sorted(f"{p.name}:{p.stat().st_size // 1024}k" for p in out.iterdir()))


if __name__ == "__main__":
    main()
