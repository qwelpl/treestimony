"""Makes the photos for sim/photos.mjs from UruDendro4 (zenodo.org/records/15653340, CC BY 4.0).
Usage: python sim/photos.py UruDendro4.zip FOLDER   Needs opencv-python and numpy."""
import json, sys, zipfile
from pathlib import Path
import cv2, numpy as np
z, out = zipfile.ZipFile(sys.argv[1]), Path(sys.argv[2]); out.mkdir(exist_ok=True)
for q in json.load(open(Path(__file__).with_name('photo-list.json'))):
    if q['id'].startswith('T0') or not q['id'].startswith(sys.argv[3] if len(sys.argv) > 3 else 'T'): continue
    im = cv2.imdecode(np.frombuffer(z.read(f"UruDendro4/images/{q['id']}.png"), np.uint8), cv2.IMREAD_COLOR); k = 2000 / max(im.shape[:2])
    cv2.imwrite(str(out / f"{q['id']}.jpg"), cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 92])
