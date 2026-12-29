"""Gets the spruce core scans for closeup/read.mjs from Zenodo record 7981462 and saves them at the
sharpness asked for, in pixels per mm, with the bark at the right. The scans lie bark first.
python closeup/cores.py URL_OR_ZIP FOLDER 50 25 15"""
import io, os, re, sys
import cv2, numpy as np, tifffile
from zipfile import ZipFile
from remotezip import RemoteZip

src, out, FULL = sys.argv[1], sys.argv[2], 50
with (RemoteZip if src.startswith('http') else ZipFile)(src) as z:
    for name in z.namelist():
        core = re.search(r'00014\d{3}[ab]', os.path.basename(name))
        if not name.endswith('.tif') or 'MACOSX' in name or not core: continue
        im = tifffile.imread(io.BytesIO(z.read(name)))[..., :3]; k = 1.9655 / 20  # the scans are 1.9655 thousandths of a mm per pixel
        im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)[:, ::-1]
        for px in map(float, sys.argv[3:]):
            a = im
            if px < FULL:  # a less sharp photo, saved as a JPEG like a phone would
                a = cv2.resize(im, None, fx=px / FULL, fy=px / FULL, interpolation=cv2.INTER_AREA)
                a = cv2.imdecode(cv2.imencode('.jpg', a[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 88])[1], 1)[:, :, ::-1]
            a = np.dstack([a, np.full(a.shape[:2], 255, 'u1')])
            open(f'{out}/{core[0]}@{px:g}.bin', 'wb').write(np.array([a.shape[1], a.shape[0]], '<i4').tobytes() + a.tobytes())
