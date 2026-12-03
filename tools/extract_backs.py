# Вырезает рубашки карт из листов Gemini (фон — пурпурный) в public/shop/*.webp
import numpy as np, sys
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
D='/mnt/user-data/attachments/d77a30f1-1089-523c-a352-613c96e98b8f/'
# лист, номер компонента, id
SRC=[('5f3b7061',1,'b_s1'),('5f3b7061',2,'b_s2'),('5f3b7061',3,'b_s3'),
 ('ee79f065',1,'b_m1'),('ee79f065',2,'b_m2'),('ee79f065',3,'b_m3'),
 ('84ca6815',1,'b_e1'),('84ca6815',2,'b_e2'),('84ca6815',3,'b_e3'),
 ('84ca6815',111,'b_e4'),('84ca6815',128,'b_e5'),('84ca6815',129,'b_e6'),('84ca6815',130,'b_e7')]
cache={}
for f,idx,out in SRC:
    if f not in cache:
        im=Image.open(D+f+'-image.jpg').convert('RGB'); a=np.asarray(im).astype(int)
        mag=(a[...,0]>170)&(a[...,2]>150)&(a[...,1]<120)
        lab,k=ndi.label(ndi.binary_opening(~mag,iterations=3)); cache[f]=(im,lab,ndi.find_objects(lab))
    im,lab,objs=cache[f]; sl=objs[idx-1]
    m=ndi.binary_fill_holes(lab[sl]==idx); m=ndi.binary_erosion(m,iterations=4)
    al=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))
    c=im.crop((sl[1].start,sl[0].start,sl[1].stop,sl[0].stop)).convert('RGBA'); c.putalpha(al)
    bb=al.point(lambda v:255 if v>20 else 0).getbbox(); c=c.crop(bb)
    c=c.resize((300,444),Image.LANCZOS); c.save('public/shop/%s.webp'%out,quality=88); print(out,bb)
