"""Run with Blender -b -t 2 -P scripts/blender/core.py, or Python with bpy 4.5."""
import bpy, math, re, sys, random
from pathlib import Path
from xml.etree import ElementTree as XML
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
for d in ['assets/blender','assets/models','assets/textures','assets/environments','assets/renders','public/assets']:
    (root/d).mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
print('Z Core / Blender',bpy.app.version_string, flush=True)

# The supplied mark uses only linear commands. Keep coordinates in the design's viewBox.
def paths(d):
    x=y=0
    it=iter(re.findall(r'[a-zA-Z]|-?(?:\d*\.)?\d+',d))
    poly=[]
    for t in it:
        if t.isalpha():
            cmd=t
            if cmd.lower()=='z':
                yield poly
                x,y=first
                poly=[]
                continue
            t=next(it)
        a=float(t)
        baseX,baseY=(x,y) if cmd.islower() else (0,0)
        if cmd.lower()=='v': y=baseY+a
        elif cmd.lower()=='h': x=baseX+a
        elif cmd.lower() in 'lm':
            x,y=baseX+a,baseY+float(next(it))
            if cmd.lower()=='m':
                first=x,y
                cmd='l' if cmd.islower() else 'L'
        else: raise ValueError(cmd)
        poly.append(((x-24.5)/10,(22-y)/10))

svg=XML.parse(root/'public/z.svg')
profiles=[p for path in svg.findall('{*}path') for p in paths(path.attrib['d'])]
assert [len(p) for p in profiles]==[10,3,3], profiles
def material(name,c,m,r,emit=0,trans=0):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    node=mat.node_tree.nodes.get('Principled BSDF')
    for key,val in [('Base Color',(*c,1)),('Metallic',m),('Roughness',r),('IOR',1.47),('Transmission Weight',trans),('Coat Weight',.25),('Emission Color',(*c,1)),('Emission Strength',emit)]:
        node.inputs[key].default_value=val
    return mat
chrome=material('Palladium',(.55,.67,.86),.94,.155)
alloy=material('Titanium',(.075,.12,.2),.91,.21)
dark=material('Carbon',(.009,.02,.045),.74,.28)
glass=material('Sapphire',(.012,.2,.92),.22,.115,.2,.59)
plasma=material('Plasma',(.008,.55,1),.1,.25,4)
indigo=material('Cobalt',(.002,.047,.93),.35,.18,2.3)
face=material('Ice',(.18,.31,.52),.88,.195)
def prism(name,pts,z,depth,mat,bevel=.025):
    n=len(pts)
    mid=Vector((sum(p[0] for p in pts)/n,sum(p[1] for p in pts)/n,z))
    verts=[Vector((*p,z+dz))-mid for dz in [-depth/2,depth/2] for p in pts]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    me=bpy.data.meshes.new(name)
    me.from_pydata(verts,[],faces)
    ob=bpy.data.objects.new(name,me)
    scene.collection.objects.link(ob)
    ob.location=mid
    me.materials.append(mat)
    bpy.context.view_layer.objects.active=ob
    import bmesh
    bm=bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    if bevel:
        mod=ob.modifiers.new('Machined edges','BEVEL')
        mod.width=bevel
        mod.segments=4 if bevel>.02 else 2
        mod.harden_normals=True
        mod.use_clamp_overlap=True
        bpy.ops.object.modifier_apply(modifier=mod.name)
        mod=ob.modifiers.new('Planar normals','WEIGHTED_NORMAL')
        mod.keep_sharp=True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    uv=me.uv_layers.new(name='Planar per axis')
    for f in me.polygons:
        axis=max(range(3),key=lambda k:abs(f.normal[k]))
        for j in f.loop_indices:
            p=me.vertices[me.loops[j].vertex_index].co
            uv.data[j].uv=(.5+p[(axis+1)%3]/6,.5+p[(axis+2)%3]/6)
    return ob

def inset(pts,d):
    # Offset polygon edges and intersect them, retaining the original silhouette.
    out=[]
    for i,p in enumerate(pts):
        v=Vector(p)
        a=(v-Vector(pts[i-1])).normalized()
        b=(Vector(pts[(i+1)%len(pts)])-v).normalized()
        s=a+b
        out.append(tuple(v+Vector((s.y,-s.x))*d/(1+a.dot(b))))
    return out

for k,poly in enumerate(profiles):
    # Each island has a separate axis so it can break away in the breakdown shot.
    for name,z,depth,mat,b,d in [
        ('Shell',-.415,.21,alloy,.063,0),('Back_trim',-.31,.04,chrome,.011,.024),
        ('Inner_core',-.22,.14,dark,.02,.05),('Light_strip',-.155,.052,plasma,.014,.013),
        ('Glass_body',.005,.3,glass,.048,0),('Field',.10,.022,indigo,.006,.021),
        ('Spacer',.16,.083,dark,.019,.025),('Silver',.203,.029,chrome,.008,.005),
        ('Panel',.30,.17,alloy,.04,.005),('Outer_rim',.389,.12,chrome,.044,0),
        ('Gasket',.441,.034,dark,.01,.047),('Tracer',.458,.019,plasma,.006,.065),
        ('Optic',.475,.044,face if k==0 else glass,.018,.08)]:
        prism(name+'_'+str(k),inset(poly,d),z,depth,mat,b)
# Flush narrow inlays, fasteners and small milled slots.
def slot(name,cx,cy,w,h,mat,z=.499,angle=0):
    o=prism(name,[(cx-w/2,cy-h/2),(cx+w/2,cy-h/2),(cx+w/2,cy+h/2),(cx-w/2,cy+h/2)],z,.008,mat,.002)
    o.rotation_euler.z=angle
for sign in [1,-1]:
    slot('Status_bar',sign*1.38,sign*1.405,.99,.038,dark)
    slot('Light',sign*1.47,sign*1.405,.69,.013,plasma,.504)
    for i in range(10):
        slot('Etch',sign*(-.99+.047*i),sign*1.73,.016,.155,dark,.5,-.41)
    for x,y in [(-1.15,1.36),(2.15,1.78)]:
        prism('Socket',[(x*sign+.04*math.cos(i*math.pi/3),y*sign+.04*math.sin(i*math.pi/3)) for i in range(6)],.499,.009,dark,.002)
        slot('Pin',x*sign,y*sign,.045,.008,chrome,.505,-.6)

# Tapered fragments cut like glass from the same material.
random.seed(44)
for i in range(9):
    a=i*2.4
    x,y=math.cos(a)*3.25,math.sin(a)*2.61
    size=random.uniform(.065,.21)
    o=prism('Fragment_'+str(i),[(x-size,y+.5*size),(x+size,y+.9*size),(x+.22*size,y-size)],random.uniform(-.84,.31),size,glass if i%3 else chrome,.01)
    o.rotation_euler=(i*.8,i*.5,i*.9)

out=root/'assets/models/z-core.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=False,export_cameras=False,export_lights=False,export_extras=False,export_tangents=False)
(root/'public/assets/z-core.glb').write_bytes(out.read_bytes())

def point(o,target=(0,0,0)):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()

world=bpy.data.worlds.new('Midnight studio')
scene.world=world
world.color=(.055,.085,.16)
def light(name,pos,energy,w,h,color):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=energy
    data.color=color
    data.shape='RECTANGLE'
    data.size=w
    data.size_y=h
    lamp=bpy.data.objects.new(name,data)
    scene.collection.objects.link(lamp)
    lamp.location=pos
    point(lamp)
light('Key',(-4,4,6),850,4,.85,(.87,.96,1))
light('Rim',(3,4,-2),1450,3,.58,(.08,.63,1))
light('Floor',(1,-4,1),800,5,.45,(.02,.23,1))
light('Strip',(5.2,1.8,6),750,.8,5,(.8,.95,1))
light('Strip_2',(2,.7,6),300,1.7,6,(.14,.42,1))
light('Kick',(-4,-1,-1),850,1,3,(.01,.4,1))
bpy.ops.object.camera_add(location=(-5,2.65,12.6))
scene.camera=bpy.context.object
from mathutils import Matrix
z_axis=scene.camera.location.normalized()
x_axis=Vector((0,1,0)).cross(z_axis).normalized()
y_axis=z_axis.cross(x_axis)
scene.camera.rotation_euler=Matrix((x_axis,y_axis,z_axis)).transposed().to_euler()
scene.camera.rotation_euler.rotate_axis('Z',-.145)
scene.camera.data.lens=68
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.max_bounces=5
scene.cycles.use_denoising=True
scene.render.threads_mode='FIXED'
scene.render.threads=2
scene.render.resolution_x=1280
scene.render.resolution_y=1080
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.filepath=str(root/'assets/renders/core.png')
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/blender/Z-Core.blend'),compress=True)
if '--no-render' not in sys.argv:
    bpy.ops.render.render(write_still=True)

