"""Step 5: shrink, trim, and give sprites a 256-colour dithered finish. python post.py <map dir> <sprites dir> <scenes dir> <repo>"""
import sys,glob,os,json
from PIL import Image,ImageEnhance,ImageFilter
R,SP,SC,REPO=sys.argv[1:]; os.makedirs(REPO+'/data',exist_ok=True)
def pop(im,c=1.06,s=1.12): return ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(s)).enhance(c)
SPRITES=R=='-'                                            # python post.py - <sprites dir> - <repo>: only the sprites found there, map and scenes stay as they are
if not SPRITES: m=Image.open(R+'/map.png').convert('RGB'); m=pop(m).filter(ImageFilter.UnsharpMask(1.2,60,2)); m.save(REPO+'/assets/map/map.webp',quality=84,method=6)
for q in()if SPRITES else('winter','autumn'):                               # python terrain.py ... winter / autumn, copied into the same folder
    if os.path.exists(f'{R}/map_{q}.png'): pop(Image.open(f'{R}/map_{q}.png').convert('RGB')).filter(ImageFilter.UnsharpMask(1.2,60,2)).save(f'{REPO}/assets/map/map_{q}.webp',quality=82,method=6)
def clean_mask(m):
    """The flat-colour pass speckles on sea cliffs: give cliff pixels to the nearest republic, open water to nobody, then smooth."""
    import numpy as np; from scipy import ndimage as nd
    a=np.round(np.array(Image.open(R+'/mask.png').convert('L'))/28).astype(int); h,w=a.shape
    c=np.array(m.resize((w,h),Image.BOX)).astype(int); blue=(c[...,2]>c[...,0]+38)&(c[...,2]>c[...,1]+8)
    lab,n=nd.label(nd.binary_opening(blue,iterations=2)); size=nd.sum(blue,lab,range(1,n+1)); sea=nd.binary_dilation(np.isin(lab,1+np.where(size>9000)[0]),iterations=3)&blue
    a[sea]=0; dist,(iy,ix)=nd.distance_transform_edt(a==0,return_indices=True); near=nd.distance_transform_edt(~sea)
    fill=(a==0)&~sea&(near<26)&(dist<14); a[fill]=a[iy,ix][fill]
    b=np.argmax([nd.gaussian_filter((a==k).astype(float),1.6) for k in range(9)],0); b[sea&(near==0)&(a==0)]=0
    for k in range(1,9):                                   # drop specks
        l,n=nd.label(b==k); sz=nd.sum(b==k,l,range(1,n+1)); b[np.isin(l,1+np.where(sz<25)[0])]=0
    l,n=nd.label(b==0); sz=nd.sum(b==0,l,range(1,n+1)); hole=np.isin(l,1+np.where(sz<200)[0]); _,(iy,ix)=nd.distance_transform_edt(hole,return_indices=True); b=b[iy,ix]
    return Image.fromarray((b*28).astype('uint8'))
if not SPRITES: clean_mask(m).save(REPO+'/assets/map/mask.png',optimize=True)
out=json.load(open(REPO+'/data/map.json' if SPRITES else R+'/anchors.json')); out['sprites']=out['sprites'] if SPRITES else {}
for f in sorted(glob.glob(SP+'/*.png')):
    k=os.path.basename(f)[:-4]; im=Image.open(f).convert('RGBA'); im=im.resize((im.width//2,im.height//2),Image.LANCZOS)
    a=im.getchannel('A').point(lambda v:0 if v<10 else v); rgb=pop(im.convert('RGB')).filter(ImageFilter.UnsharpMask(.8,70,1)); im=rgb.convert('RGBA'); im.putalpha(a); b=a.getbbox()
    cx,cy=im.width/2,im.height/2; c=im.crop(b); q=c.quantize(256,method=Image.FASTOCTREE,dither=Image.FLOYDSTEINBERG); q.save(f'{REPO}/assets/sprites/{k}.png',optimize=True)
    out['sprites'][k]=[c.width,c.height,round(cx-b[0],1),round(cy-b[1],1)]     # size + model origin (view centre)
json.dump(out,open(REPO+'/data/map.json','w'),separators=(',',':'))
if SPRITES: sys.exit()
bg={}
for f in sorted(glob.glob(SC+'/*.png')):
    k=os.path.basename(f)[:-4]; im=Image.open(f).convert('RGBA'); a=im.getchannel('A'); rgb=pop(im.convert('RGB'),1.08,1.1); bg[k]=open(f[:-3]+'txt').read()
    im=rgb.convert('RGBA'); im.putalpha(a); im.save(f'{REPO}/assets/scenes/{k}.webp',quality=82,method=6)
json.dump(bg,open(REPO+'/data/scenes.json','w'),indent=1)
