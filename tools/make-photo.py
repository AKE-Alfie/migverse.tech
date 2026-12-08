"""Make site/img/miguel.webp (+ .jpg fallback) from a source photo.
Usage: python3 tools/make-photo.py SOURCE [--zoom 1.06]
The site shows the photo in a CSS circle (object-fit: cover), so a square source is ideal.
If the source is already circle-cropped on a solid background, --zoom trims the corners/ring
so no background shows at the circle edge."""
import sys
from PIL import Image
src = sys.argv[1]
zoom = float(sys.argv[sys.argv.index('--zoom')+1]) if '--zoom' in sys.argv else 1.0
im = Image.open(src).convert('RGB')
w, h = im.size; s = min(w, h) / zoom
l, t = (w - s) / 2, (h - s) / 2
im = im.crop((round(l), round(t), round(l + s), round(t + s))).resize((704, 704), Image.LANCZOS)
im.save('site/img/miguel.webp', 'WEBP', quality=82, method=6)
im.save('site/img/miguel.jpg', 'JPEG', quality=84, optimize=True, progressive=True)
im.resize((64, 64), Image.LANCZOS).save('site/img/miguel-64.webp', 'WEBP', quality=85)
print('wrote site/img/miguel.webp', im.size)
