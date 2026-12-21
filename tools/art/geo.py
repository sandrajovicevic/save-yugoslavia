"""Step 1: turn public geodata into a small height/ownership grid.
Usage: python geo.py <dir with Natural Earth geojson> <out.npz>
Sources: Natural Earth (public domain), AWS Terrain Tiles (see docs/CREDITS.md)."""
import sys, json, math, io, urllib.request, os
import numpy as np
from PIL import Image, ImageDraw
SRC, OUT = sys.argv[1], sys.argv[2]
K = math.cos(math.radians(44)); S = 10.0          # 1 world unit = 0.1 deg latitude
LON0, LAT0 = 18.2, 44.0
def w(lon, lat): return ((lon-LON0)*K*S, (lat-LAT0)*S)
R = 62                                            # half size of grid in world units
N = 2*R+1
def polys(g): return [g['coordinates']] if g['type']=='Polygon' else g['coordinates']
C = json.load(open(f'{SRC}/ne_10m_admin_0_countries.json'))['features']
A = json.load(open(f'{SRC}/ne_10m_admin_1_states_provinces.json'))['features']
ids = {'Slovenia':1,'Croatia':2,'Bosnia and Herzegovina':3,'Republic of Serbia':4,'Serbia':4,'Montenegro':5,'North Macedonia':6,'Macedonia':6,'Kosovo':7}
Q = 8
land = Image.new('L',(N*Q,N*Q),0); own = Image.new('L',(N*Q,N*Q),0)
dl, do = ImageDraw.Draw(land), ImageDraw.Draw(own)
def px(p): x,y = w(*p[:2]); return ((x+R+.5)*Q, (R+.5-y)*Q)
borders = {}
for f in C:
    n = f['properties']['ADMIN']
    for P in polys(f['geometry']):
        if not any(8<c[0]<29 and 37<c[1]<51 for c in P[0]): continue
        pts=[px(p) for p in P[0]]
        dl.polygon(pts, fill=255)
        for h in P[1:]:
            if n not in ids: dl.polygon([px(p) for p in h], fill=255)
for f in C:
    n = f['properties']['ADMIN']
    if n in ids:
        for P in polys(f['geometry']):
            do.polygon([px(p) for p in P[0]], fill=ids[n]); borders.setdefault(ids[n],[]).append([w(*p[:2]) for p in P[0]])
voj=0
for f in A:
    p=f['properties']
    if p['admin'] in('Republic of Serbia','Serbia') and 'ojvodina' in (str(p.get('region'))+str(p.get('gn_name'))+str(p.get('geonunit'))):
        voj+=1
        for P in polys(f['geometry']):
            do.polygon([px(q) for q in P[0]], fill=8); borders.setdefault(8,[]).append([w(*q[:2]) for q in P[0]])
print('vojvodina units', voj)
Z=7; n2=2**Z
def tile(lon,lat):
    r=math.radians(lat); return (lon+180)/360*n2, (1-math.asinh(math.tan(r))/math.pi)/2*n2
cache={}
def T(x,y):
    if (x,y) not in cache:
        fn=f'{SRC}/t_{Z}_{x}_{y}.png'
        if not os.path.exists(fn): urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',fn)
        a=np.asarray(Image.open(fn).convert('RGB')).astype(float); cache[x,y]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    return cache[x,y]
H=np.zeros((N,N))
for j in range(N):
    for i in range(N):
        vals=[]
        for dx in(-.35,0,.35):
            for dy in(-.35,0,.35):
                lon=(i-R+dx)/(K*S)+LON0; lat=(j-R+dy)/S+LAT0
                tx,ty=tile(lon,lat); a=T(int(tx),int(ty)); vals.append(a[int(ty%1*256),int(tx%1*256)])
        H[j,i]=.5*np.mean(vals)+.5*np.max(vals)
L=np.asarray(land)[::-1]; O=np.asarray(own)[::-1]
rivers=[]
want={'Danube','Donau','Duna','Dunav','Sava','Drava','Drau','Drina','Neretva','Vardar','Una','Vrbas','Bosna','Tisza','Tisa','Velika Morava','Morava','Južna Morava','Zapadna Morava','Kupa','Mura','Dunarea','Dunărea'}
for fn in('ne_10m_rivers_lake_centerlines','ne_10m_rivers_europe'):
    for f in json.load(open(f'{SRC}/{fn}.json'))['features']:
        nm=f['properties'].get('name') or ''
        if nm in want and f['geometry']:
            g=f['geometry']; Ls=[g['coordinates']] if g['type']=='LineString' else g['coordinates']
            for l in Ls:
                q=[w(*p[:2]) for p in l]; q=[p for p in q if abs(p[0])<R and abs(p[1])<R]
                if len(q)>1: rivers.append((nm,q))
print(sorted({r[0] for r in rivers}), 'maxH',H.max())
np.savez_compressed(OUT,H=H,L=L,O=O,Q=Q,R=R)
json.dump({'borders':borders,'rivers':rivers},open(OUT.replace('.npz','.json'),'w'))
