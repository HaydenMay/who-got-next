"""The Underpass. Run from the repo root with Blender 4.3:
blender -b --factory-startup --python-exit-code 1 -P tools/art/underpass.py -- /tmp/Underpass.blend
All lengths are game units. Blender (x,-z,y) maps to Three (x,y,z).
The compact exporter preserves linked mesh instances and material slots.
"""
from pathlib import Path
from math import pi, sin, cos, radians
from mathutils import Vector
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
def strip(x0,y0,x1,y1,col='efdfc7'):
    poly([(x0,.04,y0/s),(x0,.04,y1/s),(x1,.04,y1/s),(x1,.04,y0/s)],col)


W,H = court['W'],court['H']
part('Asphalt','slab')
poly([(-35,0,0),(-35,0,730),(445,0,730),(445,0,0)],'353442')
L = court['lines']
x,y,w,h = L['lane']
part('Plum','paint')
strip(x,y,x+w,y+h,'774c68')
d = 1.1
part('Lane ticks','paint')
for t in [56,76,97]:
    for a in [x-6,x+w]:
        strip(a,y+t-d,a+6,y+t+d)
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
              for j,q in [(i,r-d),(i+1,r-d),(i+1,r+d),(i,r+d)]],'efdfc7')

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
part('Board','glass',[(cx,rh+9,rz-11)])
block(0,0,0,36,23,1.6,'adbed0')
part('Target',origins=[(cx,rh+9,rz-11)])
block(0,-11,0,37,2.6,2.4,iron)
iron = 'ffe9d5'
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

# Full-height abutment and the continuous underside of a road deck.
# The ceiling is an interior layer. The overhead diagnostic view sees through it.
left,right,back,end = -35,445,12,730
part('Abutment','wall')
poly([(left,0,back),(right,0,back),(right,230,back),(left,230,back)],'524e57')
part('Expansion strip')
block(cx,2.1,12.6,480,4.2,1.2,'37313d')
part('Soffit','roof')
block(cx,235,371,860,10,718,'282534')
part('Girders','roof',[(x,0,0) for x in range(-155,600,45)])
block(0,222,371,4,16,718,'373442')
block(0,214,371,11,2.3,718,'494451')
# The fixed follow lens can rise to y=170. The rear spans clear the full
# sweep, while the downstand at the wall carries the first light bank.
bays = [35,182,329,476,623]
def rise(z):
    return 0 if z==35 else 32

part('Crossbeams','roof',[(cx,rise(z),z) for z in bays])
block(0,172,0,820,16,12,'393644')
for y in (163,181):
    block(0,y,0,820,2.4,16,'55505a')
for x in range(-240,250,60):
    block(x,172,6,9,16,1,'45424c')
    for y in (166,178):
        span((x,y,6),(x,y,7),1.5,1.5,'87818a',n=6)
part('Header')
block(cx,198,35,820,32,11,'363541')
part('Bridge piers',origins=[(x,rise(z),z) for x in (-48,458,-177,587) for z in bays])
block(0,50,0,26,164,33,'494956')
for i in range(7):
    block(0,133+i*4.5,0,26+i*i*1.55,4.6,33,'494956')
block(0,-2,0,29,60,36,'343141')
# Convex steel collars and vertical recesses break up the faces of the piers.
for a in (-1,1):
    block(9*a,76,16.7,1,112,.5,'343541')
block(0,29,0,29.6,2,36.6,'31313d')
part('Side passages')
block(cx,-2,370,900,3,730,'191e2b')
for x in (-225,635):
    block(x,115,368,10,230,724,'101420')
part('Retaining ledge',origins=[(x,0,0) for x in (-23,433)])
block(0,7,371,7,14,718,'514d5e')
block(0,14,371,8,1,718,'787283')
for y in (15,64):
    span((0,y,12),(0,y,730),1.7,1.7,'666672',n=7)
part('Fence uprights',origins=[(x,0,z) for x in (-23,433) for z in range(14,731,65)])
span((0,14,0),(0,65,0),2,2,'676271',n=7)
part('Fence','weave',[(x,0,0) for x in (-23,433)])
poly([(0,15,12),(0,15,730),(0,64,730),(0,64,12)],'726f86')
part('Overhead housings','roof',[(x,rise(z),z) for x in (76,205,334) for z in bays])
block(0,161,0,25,3,14,'282632')
block(0,159.2,0,21,1.1,12,'fff5e6')
for x,c in [(9,'76faff'),(401,'ef8bff')]:
    part('Wall light '+str(x),origins=[(x,0,0)])
    block(0,105,15,32,5,5,'292234')
    block(0,104,17.7,29,2.2,1.6,c)
    block(0,117,13,.8,24,1,'403e4c')
    for z in bays[1:]:
        u = -70 if x<205 else 70
        block(u,126,z,23,5,5,'292234')
        block(u,126,z+2.8,20,2,1,c)
        block(u,126,z-2.8,20,2,1,c)
        block(u,148,z,1,40,1,'373442')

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
        if finish in ('weave','wall','slab'):
            uv = mesh.uv_layers.new()
            for face in mesh.polygons:
                for j,idx in enumerate(face.loop_indices):
                    x,y,z = mesh.vertices[mesh.loops[idx].vertex_index].co
                    if finish=='wall':
                        uv.data[idx].uv = ((x+35)/480,z/198)
                    elif finish=='slab':
                        uv.data[idx].uv = ((x+35)/480,1+y/730)
                    else:
                        uv.data[idx].uv = (-y/16,z/16)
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
(root/'src/render/underpass-data.js').write_text('// Generated by tools/art/underpass.py\nWGN.underpassData=[\n'+',\n'.join(data)+'\n];\n')
if '--' in sys.argv:
    args = sys.argv[sys.argv.index('--')+1:]
    # Optional browser-baked maps for material preview. The shipped JS
    # regenerates these from paths, paint triangles and a local PRNG.
    if len(args)>1:
        for name,(finish,*_) in parts.items():
            if finish=='paint':
                bpy.data.objects[name].hide_render = True
                bpy.data.objects[name].hide_set(True)
            if finish not in ('slab','wall','weave'):
                continue
            mat = bpy.data.meshes[name].materials[0]
            mat.use_nodes = True
            tree = mat.node_tree
            tex = tree.nodes.new('ShaderNodeTexImage')
            tex.image = bpy.data.images.load(str(Path(args[1],finish+'.png').resolve()))
            tex.image.pack()
            tex.extension = 'REPEAT' if finish=='weave' else 'EXTEND'
            shader = tree.nodes.get('Principled BSDF')
            tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
            if finish=='weave':
                tree.links.new(tex.outputs['Alpha'],shader.inputs['Alpha'])
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(args[0]).resolve()))
