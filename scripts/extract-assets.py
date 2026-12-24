"""Extract the supplied artwork. Requires Pillow only when regenerating assets."""
from pathlib import Path
import base64
import re
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
from io import BytesIO

root = Path(__file__).resolve().parent.parent
out = root / 'public' / 'assets'
out.mkdir(parents=True, exist_ok=True)
source = (root / 'rawhtml.html').read_text()
images = [Image.open(BytesIO(base64.b64decode(m.group(1)))).convert('RGBA')
          for m in re.finditer(r'data:image/png;base64,([A-Za-z0-9+/=]+)', source)]
scene = images[0].convert('RGB')
scene.save(out / 'reference.png', optimize=True)
names = {1:'football',2:'queen',3:'goalpost',4:'jack',5:'ace',6:'red-helmet',
         7:'king',8:'stadium',9:'blue-helmet',10:'jersey',14:'quarterback',
         15:'ten',16:'trophy'}
for index, name in names.items():
    images[index].save(out / f'{name}.png', optimize=True)

# Replace the printed symbols with the original cream reel surface.
clean = scene.copy()
pixels = clean.load()
original = scene.load()
for y in range(187, 458):
    left, right = original[281,y], original[863,y]
    for x in range(275, 872):
        t = max(0, min(1, (x-281)/(863-281)))
        pixels[x,y] = tuple(round(a*(1-t)+b*t) for a,b in zip(left,right))
# Restore the fine grid lines from the reference.
for x in (392,512,632,752):
    clean.paste(scene.crop((x,187,x+1,458)), (x,187))
for y in (253,321,389):
    clean.paste(scene.crop((275,y,872,y+1)), (275,y))
clean.save(out / 'desktop.png', optimize=True)
clean.crop((176,54,973,541)).save(out / 'cabinet.png', optimize=True)

# A quiet stadium backdrop for the portrait arrangement.
back = scene.crop((0,0,170,610)).resize((800,960), Image.Resampling.BICUBIC)
back = back.filter(ImageFilter.GaussianBlur(12))
back = ImageEnhance.Brightness(back).enhance(.72)
back.save(out / 'portrait-bg.jpg', quality=90)

# Clear changing labels while retaining the reference's metallic surfaces.
desktop = Image.open(out / 'desktop.png').convert('RGB')
p = desktop.load()
for x0,y0,x1,y1,sample in [(73,640,155,666,165),(989,640,1047,666,980),
                           (440,630,705,658,715),(506,500,642,522,650)]:
    for y in range(y0,y1):
        color=p[sample,y]
        for x in range(x0,x1): p[x,y]=color
desktop.save(out / 'desktop.png', optimize=True)
cabinet=desktop.crop((176,54,973,541))
cabinet.save(out / 'cabinet.png', optimize=True)
