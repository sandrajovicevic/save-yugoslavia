"""Shared Blender helpers: materials, low-poly primitives, isometric camera, render."""
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix
_m={}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear()
def hexc(h):
    h=h.lstrip('#'); f=lambda c:(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)
    return tuple(f(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
def mat(col,rough=.8,metal=0,emit=0,noise=.12,scale=6,name=None):
    k=(col,rough,metal,emit,noise,scale)
    if k in _m: return _m[k]
    m=bpy.data.materials.new(name or col); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    c=hexc(col); b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=emit
    elif noise:
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=6
        t=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(t.outputs['Object'],n.inputs['Vector'])
        r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.7
        r.color_ramp.elements[0].color=tuple(x*(1-noise*2) for x in c[:3])+(1,); r.color_ramp.elements[1].color=tuple(min(1,x*(1+noise)) for x in c[:3])+(1,)
        nt.links.new(n.outputs['Fac'],r.inputs['Fac']); nt.links.new(r.outputs['Color'],b.inputs['Base Color'])
    _m[k]=m; return m
def M(m): return mat(m) if isinstance(m,str) else m
G=[]                                   # transform stack
class at:
    def __init__(s,x=0,y=0,z=0,rz=0,s_=1): s.m=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(rz),4,'Z')@Matrix.Scale(s_,4)
    def __enter__(s): G.append(G[-1]@s.m if G else s.m)
    def __exit__(s,*a): G.pop()
def put(me,m,name='o',smooth=False):
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    if G: o.matrix_world=G[-1].copy()
    if m is not None: me.materials.append(M(m))
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return o
def mesh(v,f,m,smooth=False):
    me=bpy.data.meshes.new('m'); me.from_pydata(v,[],f); me.update()
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    return put(me,m,smooth=smooth)
def box(x,y,z,sx,sy,sz,m,rz=0,bev=0):
    """centre x,y ; z = bottom"""
    a,b=sx/2,sy/2; c,s=math.cos(math.radians(rz)),math.sin(math.radians(rz))
    v=[(x+c*p-s*q,y+s*p+c*q,z+r) for r in(0,sz) for p,q in((-a,-b),(a,-b),(a,b),(-a,b))]
    o=mesh(v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
    if bev: d=o.modifiers.new('b','BEVEL'); d.width=bev; d.segments=3
    return o
def cyl(x,y,z,r,h,m,r2=None,n=20,smooth=True):
    r2=r if r2 is None else r2; v=[];f=[]
    for k in range(n):
        a=2*math.pi*k/n; v+= [(x+r*math.cos(a),y+r*math.sin(a),z),(x+r2*math.cos(a),y+r2*math.sin(a),z+h)]
    f=[(2*k,2*((k+1)%n),2*((k+1)%n)+1,2*k+1) for k in range(n)]+[tuple(range(0,2*n,2)),tuple(range(1,2*n,2))]
    o=mesh(v,f,m)
    if smooth:
        for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
    return o
def ball(x,y,z,r,m,sx=1,sy=1,sz=1,sub=3):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r); me=bpy.data.meshes.new('b')
    for v in bm.verts: v.co=Vector((v.co.x*sx+x,v.co.y*sy+y,v.co.z*sz+z))
    bm.to_mesh(me); bm.free(); return put(me,m,smooth=True)
def prism(pts,y0,y1,m):
    """extrude XZ profile along Y"""
    n=len(pts); v=[(x,y0,z) for x,z in pts]+[(x,y1,z) for x,z in pts]
    return mesh(v,[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m)
def slab(pts,z0,z1,m):
    n=len(pts); v=[(x,y,z0) for x,y in pts]+[(x,y,z1) for x,y in pts]
    return mesh(v,[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m)
def bar(p,q,r,m,n=8):
    p,q=Vector(p),Vector(q); d=q-p; R=d.to_track_quat('Z','Y').to_matrix()
    v=[];
    for k in range(n):
        a=2*math.pi*k/n; o=R@Vector((r*math.cos(a),r*math.sin(a),0)); v+=[tuple(p+o),tuple(q+o)]
    return mesh(v,[(2*k,2*((k+1)%n),2*((k+1)%n)+1,2*k+1) for k in range(n)]+[tuple(range(0,2*n,2)),tuple(range(1,2*n,2))],m)
def roof(x,y,z,sx,sy,h,m,rz=0):
    with at(x,y,z,rz): return prism([(-sx/2,0),(sx/2,0),(0,h)],-sy/2,sy/2,m)
def star(x,y,z,r,t,m,rz=0,flat=False):
    p=[(r*(1 if k%2==0 else .382)*math.sin(k*math.pi/5),r*(1 if k%2==0 else .382)*math.cos(k*math.pi/5)) for k in range(10)]
    with at(x,y,z,rz): return slab(p,0,t,m) if flat else prism(p,-t/2,t/2,m)
def scene(w,h,samples=48,transparent=True,sun=3.2,sky=(.55,.68,.9),skyp=.75,sunrot=(48,0,-70),suncol=(1,.93,.8),view='AgX - Punchy'):
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.samples=samples; c.use_denoising=True; c.max_bounces=4
    s.render.resolution_x,s.render.resolution_y=w,h; s.render.film_transparent=transparent
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='AgX'
    try: s.view_settings.look=view
    except Exception as e: print(e)
    W=bpy.data.worlds.new('w'); s.world=W; W.use_nodes=True; bg=W.node_tree.nodes['Background']; bg.inputs[0].default_value=sky+(1,); bg.inputs[1].default_value=skyp
    L=bpy.data.lights.new('sun','SUN'); L.energy=sun; L.angle=.03; L.color=suncol; o=bpy.data.objects.new('sun',L); o.rotation_euler=[math.radians(a) for a in sunrot]; s.collection.objects.link(o)
    return s
def iso(cx,cy,cz,width,az=-45,el=30,dist=300):
    """camera azimuth: direction it stands in, degrees from +x. az=-135 => stands SW looking NE"""
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=width; c.clip_end=2000; o=bpy.data.objects.new('c',c)
    a,e=math.radians(az),math.radians(el); d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)))
    o.location=Vector((cx,cy,cz))+d*dist; o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera=o; return o
def render(path): bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
