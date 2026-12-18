#!/usr/bin/env python3
"""Render the Sunshine Bot OG image (1280x640) — editorial dark slate + amber."""
from PIL import Image, ImageDraw, ImageFont
import math

W, H = 1280, 640
FONT = "/usr/share/fonts/truetype/dejavu"

def font(name, size):
    return ImageFont.truetype(f"{FONT}/{name}", size)

def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))

# Dark slate backdrop with a warm amber glow in the upper-right.
bg_top, bg_bot = (18, 22, 30), (28, 24, 20)
img = Image.new("RGB", (W, H), bg_top)
px = img.load()
for y in range(H):
    base = lerp(bg_top, bg_bot, y / (H - 1))
    for x in range(W):
        # Soft amber radial wash (right side) for depth without washing out text.
        dx, dy = (x - 1080) / 520, (y - 180) / 380
        glow = max(0.0, 1.0 - math.sqrt(dx * dx + dy * dy))
        amber = (255, 168, 56)
        c = lerp(base, amber, glow * 0.18)
        px[x, y] = c

draw = ImageDraw.Draw(img, "RGBA")

# Subtle technical grid.
grid = (255, 196, 110, 18)
for x in range(0, W, 40):
    draw.line([(x, 0), (x, H)], fill=grid, width=1)
for y in range(0, H, 40):
    draw.line([(0, y), (W, y)], fill=grid, width=1)

# Soft sun disc (right) — glow only, kept clear of title/card.
cx, cy, r = 1080, 200, 88
for gr in range(r + 120, r, -3):
    a = int(55 * (1 - (gr - r) / 120))
    draw.ellipse([cx - gr, cy - gr, cx + gr, cy + gr], fill=(255, 186, 72, max(a, 0)))
for i in range(r, 0, -1):
    t = i / r
    c = lerp((255, 152, 40), (255, 236, 180), 1 - t)
    draw.ellipse([cx - i, cy - i, cx + i, cy + i], fill=c + (255,))

# Accent ray ticks (short, restrained).
for k in range(6):
    ang = math.radians(-30 + k * 48)
    x1 = cx + math.cos(ang) * (r + 14)
    y1 = cy + math.sin(ang) * (r + 14)
    x2 = cx + math.cos(ang) * (r + 42)
    y2 = cy + math.sin(ang) * (r + 42)
    draw.line([x1, y1, x2, y2], fill=(255, 196, 96, 200), width=5)

# Left accent bar (brand stripe).
draw.rectangle([0, 0, 10, H], fill=(255, 168, 48, 255))

# Title + subtitle — large, high-contrast, left-weighted for thumbnail legibility.
title = "sunshine-bot"
subtitle = "Commit-cited praise from your git history"
draw.text((64, 56), title, font=font("DejaVuSans-Bold.ttf", 72), fill=(255, 248, 236))
draw.text((66, 148), subtitle, font=font("DejaVuSans.ttf", 30), fill=(232, 198, 140))

# Terminal / Slack preview card with two short commit-cited compliments.
card = [56, 220, 820, 500]
draw.rounded_rectangle(card, radius=16, fill=(10, 14, 20, 230))
draw.rounded_rectangle(card, radius=16, outline=(255, 176, 64, 90), width=2)

# Fake window chrome dots.
for i, col in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]):
    ox = 78 + i * 22
    draw.ellipse([ox, 238, ox + 12, 250], fill=col + (255,))

draw.text((170, 234), "sunshine preview", font=font("DejaVuSansMono.ttf", 18), fill=(160, 170, 185))

# Compliment 1
draw.text((78, 278), "simplicity  ·  e8ef649", font=font("DejaVuSansMono.ttf", 20), fill=(255, 186, 72))
draw.text((78, 310), 'Chose subtraction in e8ef649: "remove dead', font=font("DejaVuSans.ttf", 22), fill=(245, 242, 236))
draw.text((78, 340), 'helpers from the parser."', font=font("DejaVuSans.ttf", 22), fill=(245, 242, 236))

# Divider
draw.line([(78, 380), (798, 380)], fill=(255, 196, 110, 40), width=1)

# Compliment 2
draw.text((78, 398), "reliability  ·  a6b639b", font=font("DejaVuSansMono.ttf", 20), fill=(255, 186, 72))
draw.text((78, 430), 'Stabilized the path in a6b639b: "fix crash', font=font("DejaVuSans.ttf", 22), fill=(245, 242, 236))
draw.text((78, 460), 'on empty webhook payload."', font=font("DejaVuSans.ttf", 22), fill=(245, 242, 236))

# Bottom bar
bar_y = 548
draw.rectangle([0, bar_y, W, H], fill=(12, 15, 20, 255))
draw.line([(0, bar_y), (W, bar_y)], fill=(255, 168, 48, 180), width=2)
draw.text((64, 572), "github.com/Cartooli/sunshine-bot",
          font=font("DejaVuSans.ttf", 22), fill=(232, 198, 140))
draw.text((640, 572), "MIT · Zero dependencies · Node CLI & GitHub Action",
          font=font("DejaVuSans.ttf", 20), fill=(180, 188, 200))

out = "og-image.png"
img.save(out)
print("wrote", out, img.size)
