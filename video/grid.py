"""Makes the sheet of test photos for the video. Usage: python video/grid.py FOLDER (the folder used by sim/photos.mjs)"""
import json, sys
from PIL import Image
from pathlib import Path
here = Path(__file__).parent; ids = [p['id'] for p in json.load(open(here.parent / 'sim/photos.json'))['list']]
W = 15; sheet = Image.new('RGB', (W * 120, -(-len(ids) // W) * 120))
for i, k in enumerate(ids):
    im = Image.open(f'{sys.argv[1]}/{k}.jpg'); s = min(im.size); a, b = (im.width - s) // 2, (im.height - s) // 2
    sheet.paste(im.crop((a, b, a + s, b + s)).resize((120, 120), Image.LANCZOS), (i % W * 120, i // W * 120))
sheet.save(here / 'assets/grid.jpg', quality=88)
