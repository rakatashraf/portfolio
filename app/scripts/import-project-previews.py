"""Convert reviewed, genuine screenshots to optimized local assets. No invented UI."""
import argparse
from pathlib import Path
from PIL import Image
p=argparse.ArgumentParser()
p.add_argument('--agri',type=Path)
p.add_argument('--native',type=Path)
args=p.parse_args()
out=Path(__file__).resolve().parents[1]/'public/assets/projects'
out.mkdir(parents=True,exist_ok=True)
def convert(source,name,maxsize=(1440,1440)):
    im=Image.open(source).convert('RGB')
    assert im.width>=320 and im.height>=320, f'Invalid screenshot: {source}'
    im.thumbnail(maxsize,Image.Resampling.LANCZOS)
    im.save(out/(name+'.webp'),'WEBP',quality=89,method=6)
if args.agri:
    for name in ['agrifusion-fields','agrifusion-home','agrifusion-research']:
        convert(args.agri/(name+'.png'),name,(1440,960))
if args.native:
    for name in ['hallmate-resident','hallmate-admin','luxe-login','luxe-register']:
        convert(args.native/(name+'.png'),name,(720,1560))
    for names,cover in [(['hallmate-resident','hallmate-admin'],'hallmate-cover'),(['luxe-login','luxe-register'],'luxe-cover')]:
        canvas=Image.new('RGB',(1440,960),'#19221D')
        for index,name in enumerate(names):
            im=Image.open(out/(name+'.webp')).convert('RGB')
            im.thumbnail((580,880),Image.Resampling.LANCZOS)
            x=(index*720)+(720-im.width)//2
            y=(960-im.height)//2
            canvas.paste(im,(x,y))
        canvas.save(out/(cover+'.webp'),'WEBP',quality=92,method=6)
