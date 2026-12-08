"""Fetch licensed editorial images once; production uses local optimized WebP assets."""
from pathlib import Path
from urllib.request import Request, urlopen
from io import BytesIO
from PIL import Image, ImageOps
out=Path(__file__).resolve().parents[1]/'public/assets/capabilities'
out.mkdir(parents=True,exist_ok=True)
sources={"product":3471423,"business":7433848,"data":4405367,"technology":6424590}
for name,ident in sources.items():
    path=out/(name+'.webp')
    if path.exists():
        with Image.open(path) as im: im.verify()
        continue
    url=f'https://images.pexels.com/photos/{ident}/pexels-photo-{ident}.jpeg?auto=compress&cs=tinysrgb&w=1600'
    req=Request(url,headers={'User-Agent':'Mozilla/5.0 (Portfolio editorial assets)'})
    with urlopen(req,timeout=40) as resp:
        raw=resp.read(12_000_000)
    with Image.open(BytesIO(raw)) as original:
        image=ImageOps.fit(ImageOps.exif_transpose(original).convert('RGB'),(1200,800),method=Image.Resampling.LANCZOS,centering=(.5,.5))
        image.save(path,'WEBP',quality=83,method=6)
    print(name,path.stat().st_size)
