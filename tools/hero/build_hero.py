"""Build the landing hero from one exterior picture of the house.

The landing is three layers: the picture, the giant "better homes" wordmark,
and the same picture again with its sky cut away, so the wordmark sits behind
the roof. This script makes everything the page needs from a source image:

    public/hero/hero-desktop.webp        the picture, up to 2880 px wide
    public/hero/hero-desktop-1920.webp   the picture, up to 1920 px wide
    public/hero/hero-desktop-mask.webp   alpha mask: opaque house, clear sky
    public/hero/hero-mobile.webp         portrait picture
    public/hero/hero-mobile-mask.webp    its mask
    src/data/hero.json                   sizes and where the roofline sits

Usage (from the project root):

    python3 -m venv .venv-hero && .venv-hero/bin/pip install pillow numpy scipy
    .venv-hero/bin/python tools/hero/build_hero.py exterior.png
    .venv-hero/bin/python tools/hero/build_hero.py exterior.png --mobile exterior-portrait.png

Without --mobile the portrait picture is cropped out of the landscape one,
centred on the house. A real portrait image is sharper on phones.

    --masks-only   keep the pictures already in public/hero, redo masks + json
    --preview DIR  also write check images (sky painted magenta) into DIR
    --edge, --tol  tune the cut if sky is left behind or the house is eaten
    --seed X,Y     point at a pocket of sky the cut missed, e.g. one enclosed
                   between two trees (fractions of the landscape picture's
                   width and height; repeatable)

The cut works best on a plain sky: it treats as sky everything smooth that is
connected to the top edge of the frame, then tidies the gaps between leaves.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'hero'
DATA = ROOT / 'src' / 'data' / 'hero.json'
PORTRAIT = 1290 / 2400


def load(path):
    return Image.open(path).convert('RGB')


def sky_mask(img, edge=0.035, tol=0.085, seeds=()):
    """Boolean array, True where the pixel is sky."""
    rgb = np.asarray(img, dtype=np.float32) / 255.0
    h, w, _ = rgb.shape
    soft = ndi.gaussian_filter(rgb, sigma=(0.8, 0.8, 0))

    # Smooth = no strong edge in any channel
    grad = np.zeros((h, w), np.float32)
    for c in range(3):
        gx = ndi.sobel(soft[..., c], axis=1)
        gy = ndi.sobel(soft[..., c], axis=0)
        grad = np.maximum(grad, np.hypot(gx, gy) / 4.0)
    smooth = grad < edge

    # Sky starts as the smooth region reachable from the top edge
    labels, n = ndi.label(smooth)
    top = np.unique(labels[:3, :])
    hand = [labels[int(y * h), int(x * w)] for x, y in seeds]
    sky = np.isin(labels, top[top > 0]) | np.isin(labels, [l for l in hand if l > 0])
    # The horizon, roughly: nothing below it is ever taken for sky
    floor = int(np.flatnonzero(sky.any(axis=1)).max()) + 4
    above = (np.arange(h) <= floor)[:, None]

    # A tree or a band of cloud can fence a pocket of sky off against the
    # side of the frame. Take in smooth regions that touch a side, stay above
    # the horizon, and are made of colours the sky is already known to
    # contain (a coarse colour histogram).
    q = np.minimum((rgb * 16).astype(np.int32), 15)
    code = q[..., 0] * 256 + q[..., 1] * 16 + q[..., 2]
    seen = np.zeros((16, 16, 16), bool)
    seen.ravel()[np.unique(code[sky])] = True
    seen = ndi.binary_dilation(seen).ravel()
    known = seen[code]
    sides = np.unique(np.concatenate([labels[:, :2].ravel(), labels[:, -2:].ravel()]))
    total = np.bincount(labels.ravel(), minlength=n + 1)
    match = np.bincount(labels.ravel(), weights=known.ravel(), minlength=n + 1)
    rows = np.broadcast_to(np.arange(h)[:, None], (h, w))
    lowest = ndi.maximum(rows, labels, np.arange(n + 1))
    pockets = [l for l in sides if l > 0 and total[l] > 400 and match[l] / total[l] > 0.8 and lowest[l] <= floor]
    sky |= np.isin(labels, pockets)

    # Grow up to the true edges: ask what colour the sky is nearby (a
    # normalised blur of the sky known so far) and take in matching pixels
    # that touch it. Sky-coloured patches that do not touch it (glass
    # reflecting the evening) stay solid.
    sigma = max(6, w / 120)
    for _ in range(2):
        weight = ndi.gaussian_filter(sky.astype(np.float32), sigma)
        local = np.stack([
            ndi.gaussian_filter(rgb[..., c] * sky, sigma) / np.maximum(weight, 1e-4)
            for c in range(3)
        ], axis=-1)
        close = (np.linalg.norm(rgb - local, axis=-1) < tol) & (weight > 0.04) & above
        cand, _ = ndi.label(close | sky)
        touching = np.unique(cand[ndi.binary_dilation(sky, iterations=2)])
        sky = np.isin(cand, touching[touching > 0])

    # The specks between leaves: small, sky-coloured, mostly ringed by sky
    weight = ndi.gaussian_filter(sky.astype(np.float32), sigma)
    gaps, n3 = ndi.label(close & ~sky & (weight > 0.3))
    areas = np.bincount(gaps.ravel(), minlength=n3 + 1)
    small = np.flatnonzero(areas < (w * h) * 0.00012)
    sky |= np.isin(gaps, small[small > 0])
    return sky


def alpha_from(sky):
    """Feathered, slightly choked foreground alpha (uint8)."""
    fg = ndi.gaussian_filter((~sky).astype(np.float32), 0.9)
    a = np.clip((fg - 0.52) / 0.36, 0, 1)
    return (a * 255).astype(np.uint8)


def roofline(alpha):
    """Fraction of the height at which the roof begins, mid-frame.

    The upper quartile of the skyline rather than its middle, so a roof seen
    in perspective is measured near its high end and the wordmark that sits
    on this line is never half swallowed.
    """
    h, w = alpha.shape
    band = alpha[:, int(w * 0.2):int(w * 0.8)] > 127
    tops = np.where(band.any(axis=0), band.argmax(axis=0), h)
    return round(float(np.percentile(tops, 25)) / h, 4)


def save_mask(alpha, path):
    h, w = alpha.shape
    rgba = np.zeros((h, w, 4), np.uint8)
    rgba[..., 3] = alpha
    Image.fromarray(rgba, 'RGBA').save(path, 'WEBP', lossless=True, method=6)


def fit(img, max_w):
    if img.width <= max_w:
        return img
    return img.resize((max_w, round(img.height * max_w / img.width)), Image.LANCZOS)


def portrait_crop(img, alpha):
    """Portrait slice of a landscape picture, centred on the house."""
    h = img.height
    w = min(img.width, round(h * PORTRAIT))
    cols = (alpha[: int(h * 0.75)] > 127).sum(axis=0).astype(np.float64)
    cols -= cols.min()
    cx = (cols * np.arange(img.width)).sum() / max(cols.sum(), 1)
    x0 = int(np.clip(cx - w / 2, 0, img.width - w))
    return img.crop((x0, 0, x0 + w, h))


def preview(img, alpha, path):
    rgb = np.asarray(img, dtype=np.float32)
    a = (alpha.astype(np.float32) / 255)[..., None]
    out = rgb * a + np.array([255, 0, 255], np.float32) * (1 - a)
    Image.fromarray(out.astype(np.uint8)).save(path, quality=88)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('image', nargs='?', help='landscape exterior picture')
    ap.add_argument('--mobile', help='portrait exterior picture (optional)')
    ap.add_argument('--masks-only', action='store_true')
    ap.add_argument('--preview')
    ap.add_argument('--edge', type=float, default=0.035)
    ap.add_argument('--tol', type=float, default=0.085)
    ap.add_argument('--seed', action='append', default=[])
    ap.add_argument('--quality', type=int, default=82)
    args = ap.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    if args.masks_only:
        desktop = load(OUT / 'hero-desktop.webp')
        mobile = load(OUT / 'hero-mobile.webp')
    else:
        if not args.image:
            ap.error('give the exterior picture, or --masks-only')
        desktop = fit(load(args.image), 2880)
        mobile = fit(load(args.mobile), 1290) if args.mobile else None

    seeds = [tuple(float(v) for v in s.split(',')) for s in args.seed]
    cut = lambda im, seeds=(): alpha_from(sky_mask(im, args.edge, args.tol, seeds))

    # Masks are cut at 1920 wide: sharp enough for the roofline, small on the wire
    d_small = fit(desktop, 1920)
    d_alpha = cut(d_small, seeds)
    if mobile is None:
        full = np.asarray(Image.fromarray(d_alpha).resize(desktop.size, Image.BILINEAR))
        mobile = portrait_crop(desktop, full)
    m_alpha = cut(mobile)

    if not args.masks_only:
        desktop.save(OUT / 'hero-desktop.webp', 'WEBP', quality=args.quality, method=6)
        d_small.save(OUT / 'hero-desktop-1920.webp', 'WEBP', quality=args.quality, method=6)
        mobile.save(OUT / 'hero-mobile.webp', 'WEBP', quality=args.quality, method=6)
    save_mask(d_alpha, OUT / 'hero-desktop-mask.webp')
    save_mask(m_alpha, OUT / 'hero-mobile-mask.webp')

    meta = {
        'desktop': {'width': desktop.width, 'height': desktop.height, 'roof': roofline(d_alpha)},
        'mobile': {'width': mobile.width, 'height': mobile.height, 'roof': roofline(m_alpha)},
    }
    DATA.write_text(json.dumps(meta, indent=2) + '\n')

    if args.preview:
        p = Path(args.preview)
        p.mkdir(parents=True, exist_ok=True)
        preview(d_small, d_alpha, p / 'check-desktop.jpg')
        preview(mobile, m_alpha, p / 'check-mobile.jpg')

    print(json.dumps(meta, indent=2))
    for f in sorted(OUT.glob('hero-*')):
        print(f'{f.stat().st_size / 1024:8.0f} KB  {f.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
