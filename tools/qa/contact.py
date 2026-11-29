"""Contact sheet: python3 contact.py <frames_dir> <out.jpg> [cols=3] [width=1500] — labels each frame with its file name."""
import sys, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 3; W = int(sys.argv[4]) if len(sys.argv) > 4 else 1500
names = sorted(n for n in os.listdir(d) if n.lower().endswith(('.png', '.jpg')))
tw = W // cols; ims = []
for n in names:
    im = Image.open(os.path.join(d, n)).convert('RGB'); th = round(im.height * tw / im.width); ims.append((n, im.resize((tw, th))))
th = ims[0][1].height + 18; rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (tw * cols, th * rows), (20, 20, 22)); dr = ImageDraw.Draw(sheet)
for i, (n, im) in enumerate(ims):
    x, y = (i % cols) * tw, (i // cols) * th; sheet.paste(im, (x, y + 18)); dr.text((x + 4, y + 3), n, fill=(230, 230, 230))
sheet.save(out, quality=88); print(out, sheet.size)
