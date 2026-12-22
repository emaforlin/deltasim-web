"""Builds renders/shots/rig from a photo of the rig with no dash, placing the `front` shot's D0 in it.

Usage: build.py <photo> <front_dir> <out_dir> [--labels labels.json]
"""
import json, math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

photo_path, front_dir, out = sys.argv[1:4]
W, H = 2560, 1440
S = 0.4                       # scale of the front shot
OX, OY = 768, 410             # where the scaled front frame goes
WHEEL_TOP = 973.5             # top edge of the wheel's centre, in front of the cable

def to_lin(v):
    v = v / 255.0
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)

def to_srgb(v):
    v = np.clip(v, 0, 1)
    return np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055) * 255

def shoulder(v):
    return np.where(v > 0.8, 0.8 + 0.2 * np.tanh((v - 0.8) / 0.35), v)

def unshoulder(v):
    return np.where(v > 0.8, 0.8 + 0.35 * np.arctanh(np.clip((v - 0.8) / 0.2, 0, 0.998)), v)

img = np.asarray(Image.open(photo_path).convert('RGB').resize((W, H), Image.LANCZOS)).astype(np.float32)

# --- The wheel's logo, on the strip along its top edge: per-row profile taken beside it.
y0, y1, x0, x1 = 970, 994, 1100, 1462
profile = np.concatenate([img[y0:y1, 1060:1095], img[y0:y1, 1468:1500]], axis=1).mean(axis=1)
rng = np.random.default_rng(1)
patch = profile[:, None, :] + rng.normal(0, 1.5, (y1 - y0, x1 - x0, 1))
fade = np.ones(x1 - x0); ramp = np.linspace(0, 1, 12); fade[:12] = ramp; fade[-12:] = ramp[::-1]
img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - fade[None, :, None]) + patch * fade[None, :, None]

# --- Glove letters.
def unletter(x0, y0, x1, y1, size=17, thr=28):
    reg = img[y0:y1, x0:x1].copy()
    lum = reg.mean(axis=2)
    base = ndimage.gaussian_filter(ndimage.grey_opening(lum, size=(size, size)), 3)
    mask = (lum - base) > thr
    lab, n = ndimage.label(mask)
    if n == 0:
        return
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    mask = np.isin(lab, 1 + np.nonzero(sizes > 25)[0])
    mask = ndimage.binary_dilation(mask, iterations=3).astype(np.float32)
    mask = ndimage.gaussian_filter(mask, 1.5)[..., None]
    known = (mask[..., 0] < 0.05).astype(np.float32)
    num = np.stack([ndimage.gaussian_filter(reg[..., c] * known, 6) for c in range(3)], axis=2)
    fill = num / (ndimage.gaussian_filter(known, 6)[..., None] + 1e-4)
    img[y0:y1, x0:x1] = reg * (1 - mask) + fill * mask

for box in [(285, 1090, 355, 1175), (215, 1330, 290, 1410), (2205, 1080, 2275, 1170), (2270, 1330, 2340, 1395)]:
    unletter(*box)

# --- Labels, printed on the wheel.
LABELS = json.load(open(sys.argv[sys.argv.index('--labels') + 1])) if '--labels' in sys.argv else []
font_path = '/usr/share/fonts/wps-fonts/bahnschrift.ttf'
ink = np.zeros((H, W), np.float32)
ink_color = np.zeros((H, W), np.float32)
for label in LABELS:
    font = ImageFont.truetype(font_path, label.get('size', 22))
    font.set_variation_by_name(label.get('style', 'SemiBold SemiCondensed'))
    layer = Image.new('L', (W * 2, H * 2))
    d = ImageDraw.Draw(layer)
    big = ImageFont.truetype(font_path, label.get('size', 22) * 2)
    big.set_variation_by_name(label.get('style', 'SemiBold SemiCondensed'))
    d.text((label['x'] * 2, label['y'] * 2), label['text'], font=big, fill=255, anchor='mm')
    if label.get('angle'):
        layer = layer.rotate(label['angle'], center=(label['x'] * 2, label['y'] * 2), resample=Image.BICUBIC)
    a = np.asarray(layer.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
    a = ndimage.gaussian_filter(a, 0.45)
    ink = np.maximum(ink, a)
    ink_color = np.where(a > 0, label.get('level', 160), ink_color)
ink_rgb = ink_color[..., None] * np.array([1.0, 1.01, 1.04], np.float32)
img = img * (1 - ink[..., None] * 0.92) + ink_rgb * ink[..., None] * 0.92

# --- The D0, from the front shot: premultiplied light, coverage and screen.
def scaled(arr):
    """Resizes a float HxW array by S and places it at (OX, OY) in a WxH frame."""
    small = np.asarray(Image.fromarray(arr.astype(np.float32), 'F').resize((round(W * S), round(H * S)), Image.LANCZOS))
    frame = np.zeros((H, W), np.float32)
    h, w = small.shape
    frame[OY:OY + h, OX:OX + w] = small[: H - OY, : W - OX]
    return frame

front_base = np.asarray(Image.open(f'{front_dir}/base.webp').convert('RGB')).astype(np.float32)
front_masks = np.asarray(Image.open(f'{front_dir}/masks.webp').convert('RGB')).astype(np.float32) / 255
front_light = unshoulder(to_lin(front_base))
case_light = np.stack([scaled(front_light[..., c]) for c in range(3)], axis=2)
alpha = np.clip(scaled(front_masks[..., 0]), 0, 1)
screen = np.clip(scaled(front_masks[..., 1]), 0, 1)

# Studio light -> the room's: darker, a little cooler.
GRADE = np.array([0.52, 0.54, 0.62], np.float32)
case_light = case_light * GRADE

# The wheel stays in front of the cable.
yy = np.arange(H, dtype=np.float32)[:, None]
behind = np.clip(WHEEL_TOP - yy, 0, 1) * np.ones((1, W), np.float32)
alpha *= behind
case_light *= behind[..., None]

# Soft shadow of the case on the base behind it.
shadow = ndimage.gaussian_filter(ndimage.shift(alpha, (10, 0), order=1), 14)
photo_light = unshoulder(to_lin(img)) * (1 - 0.55 * shadow[..., None])

light = photo_light * (1 - alpha[..., None]) + case_light
Image.fromarray(np.clip(to_srgb(shoulder(light)) + 0.5, 0, 255).astype(np.uint8)).save(f'{out}/base.webp', quality=92, method=6)

masks = np.zeros((H, W, 3), np.uint8)
masks[..., 0] = 255
masks[..., 1] = np.round(screen * 255).astype(np.uint8)
Image.fromarray(masks).save(f'{out}/masks.webp', lossless=True)

# --- Glow: the front's maps, moved the same way. Stored values are sqrt(strength / max).
front_shot = json.load(open(f'{front_dir}/shot.json'))
g = np.asarray(Image.open(f'{front_dir}/glow.webp').convert('L')).astype(np.float32) / 255
cols = front_shot['glow']['columns']
zones_y = len(front_shot['glow']['rows']) - 1
mw, mh = g.shape[1] // cols, g.shape[0] // zones_y
k = mw / W
out_glow = np.zeros_like(g)
for zy in range(zones_y):
    for zx in range(cols):
        m = g[zy * mh:(zy + 1) * mh, zx * mw:(zx + 1) * mw] ** 2
        # Same affine as the image, in map pixels.
        small = np.asarray(Image.fromarray(m, 'F').resize((round(mw * S), round(mh * S)), Image.BILINEAR))
        frame = np.zeros((mh, mw), np.float32)
        ox, oy = OX * k, OY * k
        frame = ndimage.affine_transform(
            np.pad(small, ((0, mh), (0, mw))), [1, 1], offset=[-oy, -ox], output_shape=(mh, mw), order=1)
        out_glow[zy * mh:(zy + 1) * mh, zx * mw:(zx + 1) * mw] = np.sqrt(np.clip(frame, 0, None))
gl = np.round(np.clip(out_glow, 0, 1) * 255).astype(np.uint8)
Image.fromarray(np.stack([gl] * 3, axis=2)).save(f'{out}/glow.webp', lossless=True)

# --- Camera: the front's, zoomed by S and moved so the screen lands where the case was placed.
cam = front_shot['camera']
f_front = W / 2 / math.tan(math.radians(cam['fov']) / 2)
f = f_front * S
fov = 2 * math.degrees(math.atan(W / 2 / f))
tx = OX - W / 2 * (1 - S)
ty = OY - H / 2 * (1 - S)
depth = front_shot['screen']['center'][2] - cam['position'][2]
dx, dy = tx * depth / f, ty * depth / f
position = [cam['position'][0] + dx, cam['position'][1] + dy, cam['position'][2]]
target = [cam['target'][0] + dx, cam['target'][1] + dy, cam['target'][2]]
shot = {
    "width": W, "height": H, "bloom": 0.05,
    "camera": {"position": [round(v, 4) for v in position], "target": [round(v, 4) for v in target],
               "fov": round(fov, 5), "aperture": 0, "focus": 0},
    "screen": front_shot['screen'],
    "glow": front_shot['glow'],
}
with open(f'{out}/shot.json', 'w') as fh:
    json.dump(shot, fh, indent=2)
    fh.write('\n')
print(json.dumps(shot['camera']))
