"""Cut the original Primal Beasts logo out of the pack-front photo (no redesign):
crop to the logo area and make the white pouch background transparent via flood fill from the crop edges."""
import sys
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGBA")
crop = im.crop((150, 560, 880, 900))
w, h = crop.size
mask = Image.new("L", (w, h), 0)
px = crop.load()
# flood fill from borders over near-white pixels
from collections import deque
seen = bytearray(w*h); q = deque()
for x in range(w):
    q.append((x,0)); q.append((x,h-1))
for y in range(h):
    q.append((0,y)); q.append((w-1,y))
def white(p): return min(p[:3])>192 and max(p[:3])-min(p[:3])<22
m = mask.load()
while q:
    x,y = q.popleft()
    i = y*w+x
    if seen[i]: continue
    seen[i]=1
    if not white(px[x,y]): continue
    m[x,y]=255
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
        nx,ny=x+dx,y+dy
        if 0<=nx<w and 0<=ny<h and not seen[ny*w+nx]: q.append((nx,ny))
mask = mask.filter(ImageFilter.GaussianBlur(0.8))
alpha = Image.eval(mask, lambda v: 255-v)
crop.putalpha(alpha)
bbox = crop.getbbox()
crop = crop.crop(bbox)
crop.save(out, optimize=True)
print("logo", crop.size)
