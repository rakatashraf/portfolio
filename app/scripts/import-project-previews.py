"""Convert reviewed, genuine screenshots to optimized local assets. No invented UI."""
import argparse
from pathlib import Path
from PIL import Image
import xml.etree.ElementTree as ET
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
    expected={'hallmate-resident':('com.example.hallmate.preview','Manage Meals'),'hallmate-admin':('com.example.hallmate.preview','View Residential Students'),'luxe-login':('com.parlour.management','Sign In'),'luxe-register':('com.parlour.management','Create Customer Account')}
    for name,(package,label) in expected.items():
        nodes=list(ET.parse(args.native/(name+'.xml')).iter('node'))
        assert any(n.get('package')==package and label in (n.get('text') or '') for n in nodes), f'Expected native screen missing: {name}'
        assert not any('responding' in (n.get('text') or '').lower() or (n.get('text') or '')=='Close app' for n in nodes), f'Emulator error dialog: {name}'
        convert(args.native/(name+'.png'),name,(720,1560))
    for names,cover in [(['hallmate-resident','hallmate-admin'],'hallmate-cover'),(['luxe-login','luxe-register'],'luxe-cover')]:
        canvas=Image.new('RGB',(1440,960),'#15212D')
        for index,name in enumerate(names):
            im=Image.open(out/(name+'.webp')).convert('RGB')
            im.thumbnail((580,880),Image.Resampling.LANCZOS)
            x=(index*720)+(720-im.width)//2
            y=(960-im.height)//2
            canvas.paste(im,(x,y))
        canvas.save(out/(cover+'.webp'),'WEBP',quality=92,method=6)
