# Вырезает одну рубашку из картинки Gemini (пурпурный фон) -> public/shop/<id>.webp (300x444)
# Использование: python3 tools/add_back.py <файл.jpeg> <id>
import numpy as np, sys
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
bg = (r > 110) & (b > 110) & (g < 0.55 * np.minimum(r, b))          # пурпурный фон вместе с тенью
lab, k = ndi.label(ndi.binary_opening(~bg, iterations=3))
big = 1 + int(np.argmax(ndi.sum(np.ones_like(lab), lab, range(1, k + 1))))
m = ndi.binary_erosion(ndi.binary_fill_holes(lab == big), iterations=3)
al = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.0))
c = im.convert('RGBA'); c.putalpha(al); bb = al.point(lambda v: 255 if v > 20 else 0).getbbox(); c = c.crop(bb)
print(out, c.size, round(c.width / c.height, 3))
c.resize((300, 444), Image.LANCZOS).save('public/shop/%s.webp' % out, quality=88)
