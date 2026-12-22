"""Step 2: render the isometric terrain. python terrain.py grid.npz outdir [scale] [summer|autumn|winter]"""
import sys,os,json,math,random; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from lib import *
G_,OUT=sys.argv[1],sys.argv[2]; SC=float(sys.argv[3]) if len(sys.argv)>3 else 1
SEASON=sys.argv[4] if len(sys.argv)>4 else 'summer'; WI=SEASON=='winter'; AU=SEASON=='autumn'
d=np.load(G_); H,L,O,Q,R=d['H'],d['L'],d['O'],int(d['Q']),int(d['R']); J=json.load(open(G_.replace('.npz','.json'))); N=2*R+1
random.seed(1974); rng=np.random.default_rng(1974); reset()
F=4                                       # sub-faces per unit: vertices every 1/F
n=(N-1)*F+1
from scipy.ndimage import zoom, gaussian_filter
from PIL import Image, ImageDraw
Hz=zoom(np.maximum(H,0),(n/N,n/N),order=1)
def samp(A,x,y): j=np.clip(((y+R+.5)*Q).astype(int),0,A.shape[0]-1); i=np.clip(((x+R+.5)*Q).astype(int),0,A.shape[1]-1); return A[j,i]
g=np.linspace(-R,R,n); X,Y=np.meshgrid(g,g)
land=samp(L,X,Y)>127; own=samp(O,X,Y)
z=(Hz/1000)**.85*2.0
z=z+gaussian_filter(rng.normal(0,1,z.shape),1.2)*.10*np.clip(Hz/700,0,1.6)
z=np.where(land,z+.16,-.35)
# rivers lower the ground
rv=Image.new('L',(n*4,n*4),0); D=ImageDraw.Draw(rv)
big={'Danube','Donau','Sava','Tisa','Drava','Drau'}
for nm,q in J['rivers']: D.line([((x+R)/(2*R)*n*4,(R-y)/(2*R)*n*4) for x,y in q],fill=255,width=6 if nm in big else 4,joint='curve')
RV=np.asarray(rv.resize((n,n),Image.BOX))[::-1]/255.
np.save(OUT+'/height.npy',z.astype('float32'))
fj,fi=np.mgrid[0:n-1,0:n-1]; fx=(g[fi]+g[fi+1])/2; fy=(g[fj]+g[fj+1])/2
fl=samp(L,fx,fy)>127; fo=samp(O,fx,fy); fh=(Hz[:-1,:-1]+Hz[1:,1:])/2
slope=np.abs(z[:-1,:-1]-z[1:,1:])+np.abs(z[1:,:-1]-z[:-1,1:]); frv=(RV[:-1,:-1]+RV[1:,1:]+RV[1:,:-1]+RV[:-1,1:])/4
sea=~(samp(L,X,Y)>127); near=gaussian_filter(sea.astype(float),F*1.6)[:-1,:-1]; near2=gaussian_filter(sea.astype(float),F*.45)[:-1,:-1]
tx,ty=np.floor(fx).astype(int),np.floor(fy).astype(int); th=(tx*73856093^ty*19349663)&0xffff; tr=(th%997)/997.
P=['#7a8f3f','#94a04a','#c9ab4b','#b98f45','#8d6b3e','#5d7a34','#4c6a30','#8f8a5e','#a39d86','#e8e8e6','#d8c48e','#2f7fa6','#b3ab8c','#bfb594','#a39e80','#e6e1d0']
k=np.zeros(fl.shape,int)
low=fh<230; k=np.where(low,np.select([tr<.24,tr<.46,tr<.66,tr<.8,tr<.88],[0,1,2,3,4],5),k)
k=np.where((~low)&(fh<520),np.select([tr<.4,tr<.65,tr<.75],[0,5,1],6),k)
k=np.where((fh>=520)&(fh<1350),np.where(tr<.35,5,6),k)
k=np.where((fh>=1350)&(fh<1900),7,k); k=np.where(fh>=1900,np.where(slope>.5,8,9),k)
karst=(near>.05)&(fh>120); k=np.where(karst,np.where(tr<.6,7,8),k)
k=np.where((near2>.12)&(fh<400),10,k); k=np.where((frv>.35)&(fh<900),11,k)
foreign=fo==0; k=np.where(foreign,np.where(fh>1700,15,np.where(fh>600,14,np.where(tr<.5,12,13))),k); k=np.where(foreign&(frv>.35),11,k)
keep=fl|(near2<.98)
idx=lambda j,i:j*n+i
sel=np.argwhere(keep); faces=[(idx(j,i),idx(j,i+1),idx(j+1,i+1),idx(j+1,i)) for j,i in sel]; km=k[keep]
me=bpy.data.meshes.new('t'); me.from_pydata([(a,b,c) for a,b,c in zip(X.ravel(),Y.ravel(),z.ravel())],[],faces); me.update()
PTS=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'places.json')))
# the ground is one painted picture seen from above: smooth rivers, hedged fields, roads, shoals, snow
from paint import ground
gi,wi=ground(H,L,O,Q,R,J['rivers'],PTS,k,SEASON,OUT)
def painted(name,col,rough):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    g=nt.nodes.new('ShaderNodeNewGeometry'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/(2*R),1/(2*R),1); mp.inputs['Location'].default_value=(.5,.5,0); nt.links.new(g.outputs['Position'],mp.inputs['Vector'])
    for f,s,cs in((col,'Base Color','sRGB'),(rough,'Roughness','Non-Color')):
        x=nt.nodes.new('ShaderNodeTexImage'); x.image=bpy.data.images.load(f); x.image.colorspace_settings.name=cs; x.extension='EXTEND'; nt.links.new(mp.outputs['Vector'],x.inputs['Vector']); nt.links.new(x.outputs['Color'],b.inputs[s])
    return m
gm=painted('ground',gi[0],gi[1]); me.materials.append(gm)
me.polygons.foreach_set('use_smooth',[True]*len(faces))
put(me,None)
sm=painted('sea',wi[0],wi[1]); mesh([(-400,-400,0),(400,-400,0),(400,400,0),(-400,400,0)],[(0,1,2,3)],sm)
def hz(x,y): j=min(n-1,max(0,int(round((y+R)*F)))); i=min(n-1,max(0,int(round((x+R)*F)))); return z[j,i]
# vegetation (instances share meshes)
def proto(f):
    G.append(Matrix.Identity(4)); before=set(bpy.data.objects); f(); obs=[o for o in bpy.data.objects if o not in before]; G.pop()
    ms=[o.data for o in obs]
    for o in obs: o.data.transform(o.matrix_world)
    for o in obs: bpy.data.objects.remove(o)
    return ms
con=[proto(lambda c=c:(cyl(0,0,.05,.13,.2,c,.05,6,False),cyl(0,0,.2,.09,.22,c,.0,6,False))) for c in(('#7f9088','#97a59d','#5f7568') if WI else ('#2f4f2a','#3a5c2e','#284525'))]
dec=[proto(lambda c=c:(ball(0,0,.17,.14,c,sub=1,sz=.9),)) for c in(('#a39a8c','#c9c8c4','#8b7f70') if WI else ('#b9772a','#a34f24','#c79a34') if AU else ('#5b7a2e','#6d8836','#4d6e2b'))]
def inst(ms,x,y,s,rz=0,zz=None):
    for m in ms:
        o=bpy.data.objects.new('i',m); o.matrix_world=Matrix.Translation((x,y,hz(x,y) if zz is None else zz))@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(s,4); bpy.context.scene.collection.objects.link(o)
cnt=0
for _ in range(60000):
    x,y=random.uniform(-R+1,R-1),random.uniform(-R+1,R-1); j=min(n-2,int((y+R)*F)); i=min(n-2,int((x+R)*F))
    if k[j,i]==6 and not foreign[j,i] and cnt<9000 and random.random()<.8: inst(random.choice(con if fh[j,i]>650 else dec),x,y,random.uniform(.8,1.35)); cnt+=1
    elif k[j,i] in(0,5) and not foreign[j,i] and random.random()<.10: inst(random.choice(dec),x,y,random.uniform(.6,1.1))
print('trees',cnt)
# towns
house=[proto(lambda c=c:(box(0,0,0,.2,.26,.13,'#e9dfc8'),roof(0,0,.13,.24,.3,.1,c))) for c in(('#dfe3e8','#b9604a','#eceff2') if WI else ('#b5482c','#a83f28','#c25a35'))]
blok=[proto(lambda c=c:(box(0,0,0,.2,.5,.42,c),box(-.105,0,.05,.01,.46,.05,'#4a5560'),box(-.105,0,.16,.01,.46,.05,'#4a5560'),box(-.105,0,.27,.01,.46,.05,'#4a5560'))) for c in('#cfc9b8','#bdb6a4','#d9cfb4')]
K=math.cos(math.radians(44))*10
T={'lj':(14.51,46.05,26),'mb':(15.65,46.55,12),'zg':(15.98,45.81,38),'ri':(14.44,45.35,13),'st':(16.47,43.53,14),'os':(18.69,45.55,11),'sa':(18.41,43.86,28),'bl':(17.19,44.77,14),'mo':(17.81,43.34,8),'ze':(17.9,44.2,8),'bg':(20.45,44.80,52),'nis':(21.9,43.32,18),'kg':(20.92,44.01,14),'ns':(19.84,45.26,20),'su':(19.67,46.09,9),'tg':(19.26,42.44,12),'pr':(21.16,42.66,16),'sk':(21.43,42.0,26),'bt':(21.33,41.03,8),'zd':(15.23,44.12,6),'pu':(13.85,44.87,6),'ce':(15.26,46.23,6),'uz':(19.85,43.86,6),'pz':(20.74,42.21,7)}
for lo,la,c in T.values():
    x0,y0=(lo-18.2)*K,(la-44)*10; used=[]
    for q in range(c*6):
        r=(q/(c*6))**.6*(.32*math.sqrt(c)+.25); a=random.uniform(0,6.28); x,y=round((x0+r*math.cos(a))/.33)*.33,round((y0+r*math.sin(a))/.33)*.33
        if (x,y) in used or hz(x,y)<0: continue
        used.append((x,y)); far=r>.55*(.32*math.sqrt(c)+.25)
        inst(random.choice(blok if (far and c>12 and random.random()<.7) else house),x,y,random.uniform(.85,1.1),random.choice([0,math.pi/2]))
        if len(used)>=c*2: break
W0,H0=int(2880*SC),int(1620*SC); VW=93
EL=35.264
s=scene(W0,H0,samples=int(os.environ.get('SPP',64)),transparent=False,sky=(.62,.72,.9),skyp=1.0,sun=4.6 if WI else 6.2,sunrot=(60,0,-150) if WI or AU else (52,0,-150),suncol=(1,.86,.66) if AU else (1,.93,.8))
CX,CY=.3,-.7
cam=iso(CX,CY,0,VW,az=-135,el=EL); render(OUT+('/map.png' if SEASON=='summer' else f'/map_{SEASON}.png'))

# projection helper: sprite anchors for the game
def proj(x,y,h):
    r=(x-CX-(y-CY))/math.sqrt(2); e=math.radians(EL); u=((x-CX)+(y-CY))/math.sqrt(2)*math.sin(e)+h*math.cos(e)
    return [round(W0/2+r*W0/VW,1),round(H0/2-u*W0/VW,1)]
def ll(lo,la,sea=False): x,y=(lo-18.2)*K,(la-44)*10; return proj(x,y,0 if sea else max(0,hz(x,y)))
out={'w':W0,'h':H0,'places':{k:ll(*v) for k,v in PTS['places'].items()},'paths':{k:[ll(*q,k in PTS['sea']) for q in v] for k,v in PTS['paths'].items()}}
json.dump(out,open(OUT+'/anchors.json','w'))
if SEASON!='summer': sys.exit()
# ownership mask: flat emission colours, no filtering
for o in [o for o in bpy.data.objects if o.type=='MESH' and o.data!=me]: bpy.data.objects.remove(o)
me.materials.clear()
for i in range(9): me.materials.append(mat('#%02x%02x%02x'%((i*28,)*3),emit=1,noise=0,rough=1))
for m in me.materials: m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0,0,0,1); m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0
me.polygons.foreach_set('material_index',np.where(frv*0>1,0,fo)[keep].astype('int32')); me.update()
for l in [o for o in bpy.data.objects if o.type=='LIGHT']: bpy.data.objects.remove(l)
s.world.node_tree.nodes['Background'].inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.view_settings.look='None'; s.cycles.samples=1; s.cycles.use_denoising=False; s.cycles.pixel_filter_type='BOX'; s.cycles.filter_width=.01; s.render.dither_intensity=0
s.render.resolution_x//=2; s.render.resolution_y//=2
render(OUT+'/mask.png')
