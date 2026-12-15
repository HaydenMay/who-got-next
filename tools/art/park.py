"""The Park, late afternoon. Run from the repo root with Blender 4.3:
blender -b --factory-startup --python-exit-code 1 -P tools/art/park.py -- /tmp/Park.blend
All lengths are game units. Blender (x,-z,y) maps to Three (x,y,z).
The compact exporter preserves linked mesh instances and material slots.
"""
from pathlib import Path
from math import pi, sin, cos, radians
from mathutils import Vector
from random import Random
import bpy
import json
import subprocess
import sys

root = Path(__file__).resolve().parents[2]
court, vis = json.loads(subprocess.check_output(['node','-e',"""
const fs=require('fs'),vm=require('vm');
const code=['namespace','court','visuals'].map(k=>fs.readFileSync('src/config/'+k+'.js','utf8')).join('\\n');
console.log(JSON.stringify(vm.runInNewContext(code+';[WGN.court,WGN.visuals]')));
"""],cwd=root))
pitch = radians(vis['pitchDeg'])
s = sin(pitch)
rim = court['hoop']
rh = vis['rimH']
rz = (rim['y']+rh*cos(pitch))/s
cx = rim['x']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
parts, materials = {}, {}
rng = Random(479)
unit = [(0,0,0)]


def part(name, finish='solid', origins=unit):
    global verts, faces, colors
    verts, faces, colors = [], [], []
    parts[name] = (finish,list(origins),verts,faces,colors)


def poly(points, color):
    start = len(verts)
    verts.extend(points)
    faces.append(list(range(start,len(verts))))
    colors.append(color)


def span(a,b,w,d,col,across=(1,0,0),n=0,taper=1):
    axis = (Vector(b)-Vector(a)).normalized()
    v = axis.cross(Vector(across)).normalized()
    u = v.cross(axis)
    section = [(cos(i*2*pi/n),sin(i*2*pi/n)) for i in range(n)] if n else [(-1,-1),(1,-1),(1,1),(-1,1)]
    j,k = len(verts),len(section)
    for end,scale in [(a,1),(b,taper)]:
        verts.extend(Vector(end)+(x*w*u+y*d*v)*(.5*scale) for x,y in section)
    faces.extend([list(range(j+k-1,j-1,-1)),list(range(j+k,j+2*k))])
    for m in range(k):
        p,q = j+m,j+(m+1)%k
        faces.append([p,q,q+k,p+k])
    colors.extend([col]*(k+2))


def block(x,y,z,w,h,d,col):
    span((x,y-h/2,z),(x,y+h/2,z),w,d,col)


# Paint islands are editable meshes. Their footprints bake onto the asphalt
# UVs at load time so the browser draws no floating or overlapping lines.
def strip(x0,y0,x1,y1,col='f6e5ca'):
    poly([(x0,.04,y0/s),(x0,.04,y1/s),(x1,.04,y1/s),(x1,.04,y0/s)],col)


W,H = court['W'],court['H']
part('Asphalt','slab')
poly([(0,0,0),(0,0,H/s),(W,0,H/s),(W,0,0)],'574f50')
L = court['lines']
x,y,w,h = L['lane']
part('Terracotta','paint')
strip(x,y,x+w,y+h,'b7654b')
d = 1.1
for key in ('outer','lane'):
    part(key,'paint')
    x,y,w,h = L[key]
    for t in (x,x+w):
        strip(t-d,y-d,t+d,y+h+d)
    for t in (y,y+h):
        strip(x+d,t-d,x+w-d,t+d)
for name,center,r,n in [('Arc',rim,court['arc'],84),('Foul line',L['ft'],L['ft']['r'],42)]:
    part(name,'paint')
    for i in range(n):
        poly([(center['x']+q*cos(pi*j/n),.04,(center['y']+q*sin(pi*j/n))/s)
              for j,q in [(i,r-d),(i+1,r-d),(i+1,r+d),(i,r+d)]],'f6e5ca')

# Welded, raked cantilever and anchor hardware. Board contact face remains at
# rim z - 11 + .8. Keep its 36 x 23 size and the original target square.
iron,trim,bolt = '39353a','585153','9d9182'
part('Standard',origins=[(cx,0,0)])
block(0,.7,24,20,1.4,15,trim)
for a in (-8,8):
    for b in (19,29):
        span((a,1.4,b),(a,2.55,b),1.8,1.8,bolt,n=6)
block(0,30.4,24,8,58,8,iron)
block(0,5.5,24,8.55,8.3,8.55,'302e34')
span((0,57,24),(0,74,64),7.95,7.2,iron)
span((0,73.9,62),(0,75,rz-12),7.7,5.9,iron)
span((0,71,60),(0,85,rz-12),2,2,trim)
span((0,71,60),(0,65,rz-12),2,2,trim)
block(0,75,rz-13,5,22,2,trim)
part('Board',origins=[(cx,rh+9,rz-11)])
block(0,0,0,36,23,1.6,'efd6b6')
for a in (-1,1):
    block(a*17.45,0,.825,.92,22.6,.16,iron)
    block(0,a*10.95,.825,35.6,.94,.16,iron)
    block(a*6.5,-4,.96,1.04,10,.23,iron)
    block(0,-4+a*5,.96,13.9,1.04,.23,iron)
    for b in (-1,1):
        span((a*15.5,b*9.4,.8),(a*15.5,b*9.4,1),.74,.74,trim,n=6)
block(0,-9.3,1.6,5,3.1,2.1,'ae4226')
part('Rim',origins=[(cx,rh,rz)])
for i in range(18):
    for j in range(6):
        a,b = i*pi/9,j*pi/3
        r = 9+1.2*cos(b)
        verts.append((r*cos(a),1.2*sin(b),r*sin(a)))
        faces.append([6*(u%18)+v%6 for u,v in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]])
        colors.append('ed5622')
part('Net','cord',[(cx,rh-.5,rz)])
for i in range(10):
    for level,r in enumerate([8.6,6.7,5.4]):
        a = pi*(i+.5*(level%2))/5
        verts.append((r*sin(a),-5*level,r*cos(a)))
    for j in range(2):
        a,b = 3*i+j,3*((i+1)%10)+j
        faces.extend([[a,a+1,b],[b,a+1,b+1]] if not j else [[a,b,b+1],[a,b+1,a+1]])
        colors.extend(['fff0d9']*2)

# Three-sided run with sleeved top rail and a return at each corner.
left,right,back,end = 2,W-2,13,453
fence = '827979'
points = [(left+(right-left)*i/6,0,back) for i in range(7)]
points += [(x,0,back+(end-back)*i/7) for x in (left,right) for i in range(1,8)]
part('Galvanized posts',origins=points)
for y1,y2,gauge,c in [(0,52,2.2,fence),(0,2,3.4,iron),(49,52.6,2.84,trim),(52.6,53.2,2.9,bolt)]:
    span((0,y1,0),(0,y2,0),gauge,gauge,c,n=8)
part('Rails')
for y,gauge in [(2,1.15),(51,1.7)]:
    span((left,y,back),(right,y,back),gauge,gauge,fence,(0,1,0),8)
    for x in (left,right):
        span((x,y,back),(x,y,end),gauge,gauge,fence,n=8)
part('Rear weave','weave')
poly([(left,2,back),(right,2,back),(right,51,back),(left,51,back)],'857c71')
part('Side weave','weave',[(x,0,0) for x in (left,right)])
poly([(0,2,back),(0,2,end),(0,51,end),(0,51,back)],'857c71')

# Paths and trees sit outside the live footprint. Nothing overhangs the players.
part('Meadow','grass')
poly([(-650,-.5,-620),(-650,-.5,710),(1050,-.5,710),(1050,-.5,-620)],'62613a')
# Raised grassy bank and tree line wrap the back and sides. The far edge
# stops below the crowns so there is no gap beneath the boughs.
part('Bank','bank')
border = [(-473,614),(-454,-361),(820,-365),(864,638)]
for (x,z),(u,w) in zip(border,border[1:]):
    poly([(x,-1,z),(u,-1,w),(u,96,w),(x,96,z)],'41422a')
part('Footpath','path')
def path(t):
    return -55-28*sin((t-180)*.006)
for x in range(-810,1230,60):
    poly([(x,-.32,path(x)),(x,-.32,path(x)+34),(x+60,-.32,path(x+60)+34),(x+60,-.32,path(x+60))],'ba9773')

trees = [(-26,-7,1.18),(430,-14,1.21),(-97,200,.89),(501,265,.82)]
for z in (-130,-281):
    for x in range(-411,815,106):
        trees.append((x+rng.randint(-40,40),z+rng.randint(-20,20),rng.uniform(.84,1.54)))
for x in (-187,603,-385,789):
    for z in range(4,622,116):
        trees.append((x+rng.randint(-26,26),z+rng.randint(-28,28),rng.uniform(.98,1.49)))
part('Bark','bark',[(x,0,z,round(scale,2)) for x,z,scale in trees])
span((0,-1,0),(4,54,2),15,12,'583b28',n=7,taper=.57)
tips = []
for i in range(4):
    a = 2.4*i
    p = (4+22*sin(a),77+i*7,20*cos(a))
    span((3,36+i*4,1),p,6,6,'544032',n=5,taper=.34)
    tips.append(p)
    q = (p[0]+17*sin(a+.65),p[1]+16,p[2]+16*cos(a+.65))
    span(p,q,2.5,2.5,'5e4734',n=4,taper=.42)
    tips.append(q)
# Crossed cutout foliage clusters, with layered silhouettes above the forks.
clusters = []
for x,z,k in trees:
    for i,(u,v,w) in enumerate(tips):
        r = rng.uniform(.72,1.19)
        clusters.append((round(x+u*k*r),round((v+6+rng.uniform(-9,9))*k),round(z+w*k*r),round(k*r,2)))
    clusters.append((x,round(136*k),z,round(1.23*k,2)))
for i in range(2):
    part('Canopy '+str(i),'leaves',clusters[i::2])
    for a in (.39+i*.83,.39+i*.83+pi/2):
        u,w = 46*cos(a),46*sin(a)
        poly([(-u,-32,-w),(u,-32,w),(u,32,w),(-u,32,-w)],'79753a')
part('Low brush','leaves',[(x,3,rng.randint(-116,-91),round(rng.uniform(.21,.53),2)) for x in range(-410,850,24)])
poly([(-46,-32,0),(46,-32,0),(46,32,0),(-46,32,0)],'585b30')
part('Hedgerow','leaves',[(x,27,-222+rng.randint(-16,15),round(rng.uniform(.92,1.54),2)) for x in range(-470,860,53)])
poly([(-46,-32,0),(46,-32,0),(46,32,0),(-46,32,0)],'454830')


def pack():
    for name,(finish,origins,vs,fs,cs) in parts.items():
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([(x,-z,y) for x,y,z in vs],[],fs)
        assert not mesh.validate(),name
        palette = list(dict.fromkeys(cs))
        for col in palette:
            if col not in materials:
                mat = materials[col] = bpy.data.materials.new(col)
                mat.diffuse_color = [(int(col[i:i+2],16)/255)**2.2 for i in (0,2,4)] + [1]
            mesh.materials.append(materials[col])
        for face,key in zip(mesh.polygons,cs):
            face.material_index = palette.index(key)
        if finish in ('weave','leaves','slab'):
            uv = mesh.uv_layers.new()
            for face in mesh.polygons:
                for j,idx in enumerate(face.loop_indices):
                    uv.data[idx].uv = [(0,0),(1,0),(1,1),(0,1)][j]
        for x,y,z,*scale in origins:
            obj = bpy.data.objects.new(name,mesh)
            obj.location = (x,-z,y)
            if scale:
                obj.scale = (scale[0],)*3
            scene.collection.objects.link(obj)
        mesh.calc_loop_triangles()
        vertices = [round(t*100) for p in mesh.vertices for t in (p.co.x,p.co.z,-p.co.y)]
        triangles = [i for t in mesh.loop_triangles for i in (*t.vertices,t.material_index)]
        yield [name,finish,origins,palette,vertices,triangles]


data = [json.dumps(row,separators=(',',':')) for row in pack()]
(root/'src/render/park-data.js').write_text('// Generated by tools/art/park.py\nWGN.parkData=[\n'+',\n'.join(data)+'\n];\n')
if '--' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[sys.argv.index('--')+1]).resolve()))
