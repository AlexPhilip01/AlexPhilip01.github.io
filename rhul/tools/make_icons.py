"""Draws the application icon (an invented mortarboard on orange, the same idea as rhul-icon.png; not the university's crest) in every size that is needed.
python3 tools/make_icons.py            needs Pillow"""
import os
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons'); os.makedirs(OUT, exist_ok=True)
def draw(size, round_=True, inset=0.0):
    N = 2048; im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); bg = Image.new('RGBA', (N, N)); p = bg.load()
    col = Image.linear_gradient('L').resize((N, N)); bg = Image.composite(Image.new('RGBA', (N, N), (196, 78, 14, 255)), Image.new('RGBA', (N, N), (240, 116, 48, 255)), col)
    mask = Image.new('L', (N, N), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, N - 1, N - 1), radius=int(N * .215) if round_ else 0, fill=255); im.paste(bg, (0, 0), mask)
    k = 1 - inset; P = lambda x, y: (N * (.5 + (x - .5) * k), N * (.5 + (y - .5) * k)); top = [(.5, .25), (.86, .415), (.5, .58), (.14, .415)]; cap = [(.285, .515), (.5, .613), (.715, .515), (.715, .655), (.63, .71), (.5, .735), (.37, .71), (.285, .655)]
    sh = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    for poly in (top, cap): d.polygon([P(x, y + .022) for x, y in poly], fill=(90, 28, 0, 90))
    sh = sh.filter(ImageFilter.GaussianBlur(N * .012)); im = Image.alpha_composite(im, Image.composite(sh, Image.new('RGBA', (N, N), (0, 0, 0, 0)), mask)); d = ImageDraw.Draw(im)
    d.polygon([P(*q) for q in cap], fill=(255, 236, 220, 255)); d.polygon([P(*q) for q in top], fill=(255, 255, 255, 255)); w = int(N * .02 * k)
    d.line([P(.5, .415), P(.80, .475), P(.80, .655)], fill=(184, 72, 12, 255), width=w, joint='curve'); x, y = P(.80, .675); r = N * .026 * k; d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, 255))
    return im.resize((size, size), Image.LANCZOS)
for s in (192, 512): draw(s).save(f'{OUT}/icon-{s}.png', optimize=True); draw(s, False, .22).convert('RGB').save(f'{OUT}/maskable-{s}.png', optimize=True)
draw(180, False, .08).convert('RGB').save(f'{OUT}/apple-180.png', optimize=True); draw(32).save(f'{OUT}/favicon-32.png', optimize=True)
if os.path.isdir(os.path.join(OUT, '..', 'desktop')):
    b = os.path.join(OUT, '..', 'desktop', 'build'); os.makedirs(b, exist_ok=True); draw(1024).save(f'{b}/icon.png', optimize=True); draw(256).save(f'{b}/icon.ico', sizes=[(n, n) for n in (16, 24, 32, 48, 64, 128, 256)])
