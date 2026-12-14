"""The Rec • kit of reusable meshes in court units. Run from the project root:
blender -b --factory-startup --python-exit-code 1 -P tools/art/rec_room.py
Optional -- /path/room.blend saves the editable architecture. Surface finishes are applied by gym3d.js to these meshes.
"""
from pathlib import Path
from mathutils import Vector
import bpy
import json
from math import pi, sin, cos, radians
import subprocess
import sys

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
parts = {}
materials = {}
steel, edge, iron = '353942', '55545a', '262a32'


def kit(name, layer, origins):
    global verts, faces, colors
    verts, faces, colors = [], [], []
    parts[name] = (layer, list(origins), verts, faces, colors)


def loft(a, b, section, color, across=(1, 0, 0)):
    # Extrude a cut profile along a structural member. Local depth = -Blender Y.
    axis = (Vector(b) - Vector(a)).normalized()
    v = axis.cross(Vector(across)).normalized()
    u = v.cross(axis)
    i, n = len(verts), len(section)
    for p in (a, b):
        for x, y in section:
            point = Vector(p) + x*u + y*v
            verts.append((point.x, -point.z, point.y))
    faces.extend([list(range(i+n-1, i-1, -1)), list(range(i+n, i+n+n))])
    for k in range(n):
        j, h = i+k, i+(k+1) % n
        faces.append([j, h, h+n, j+n])
    colors.extend([color]*(n+2))


def member(a, b, w, d, color, across=(1, 0, 0), bevel=0):
    x, y, k = w/2, d/2, bevel
    shape = [(-x,-y), (x,-y), (x,y), (-x,y)]
    if k:
        shape = [(-x+k,-y),(x-k,-y),(x,-y+k),(x,y-k),(x-k,y),(-x+k,y),(-x,y-k),(-x,-y+k)]
    loft(a, b, shape, color, across)


def rail(x, y, z, w, h, d, color, bevel=0):
    member((x,y-h/2,z), (x,y+h/2,z), w, d, color, bevel=bevel)


# Origin is the centre of the padded baseline wall. Positive depth faces the entry.
kit('Vinyl', 0, [(i*28.75-215.625,0,0) for i in range(16)])
rail(0,32,1.94,28.48,62,3.8,'1f3c56',.74)
rail(0,63,1.94,28.4,.85,3.52,'36516b',.38)
rail(0,1,1.7,28.45,1.7,3.3,'172332')
kit('Kick plate', 0, [(x,0,0) for x in (-230,230)])
rail(0,2.1,250,2,4.2,500,iron)
rail(0,4.3,250,2.2,.45,500,edge)
kit('Piers', 0, [(x,0,z) for x in (-230,230) for z in range(10,500,96)])
rail(0,88,0,8,176,8,'dac8b2',.6)
rail(0,2.1,0,9,4.2,9,steel)
rail(0,153,0,10,36,9,steel)
rail(0,138,0,12,2,11,edge)
kit('Clerestory', 0, [(-230,0,z) for z in range(58,500,96)])
for y in (98,114,130):
    rail(1.65,y,0,3.5,1.6,88,steel)
for z in (-43,-21.5,0,21.5,43):
    rail(1.8,114,z,3.5,32,1.45,steel)
rail(2,96.6,0,6,1.4,89,'8c7864',.3)
rail(1,95,0,3,1.8,88,'ac927a')
kit('Bleached ash bench', 0, [(215,0,177),(215,0,313)])
for x in (-3.75,0,3.75):
    rail(x,10.7,0,3.55,1.4,130,'c38a52',.25)
for z in (-53,0,53):
    rail(0,9.5,z,12,1.2,1.6,steel)
    rail(0,.65,z,12,1.3,2,iron)
    for x in (-4.6,4.6):
        member((x,0,z),(x*.65,10,z),1.3,1.5,steel,(0,0,1))
    member((4,8,z),(6,22,z),1.3,1.45,steel,(0,0,1))
for y in (16,20):
    rail(4,y,0,1.2,3.7,130,'c98b4d',.28)

# Suspension shoe sits behind the existing glass. No rim, net or board in this file.
kit('Basket suspension', 0, [(0,0,0)])
rail(0,114,72.6,3.4,82,3.6,steel)
rail(0,78,72.6,5,12,3.9,iron)
for s in (-1,1):
    member((0,94,72),(s*26,154,72),2.1,2.4,steel,(0,0,1))
    member((0,89,72),(0,149,72+s*35),2.3,2.3,steel)
    rail(s*26,152,72,5,6,5,edge)
rail(0,153,72,62,3.5,5,steel)

# Layer 1 is visible to cameras inside the gym. The orthographic cameras
# look through the roof and entry wall like an architectural cutaway.
kit('Open web joist', 1, [(0,0,z) for z in range(10,500,96)])
for y in (151,173):
    rail(0,y,0,460,4,1.7,steel)
    for j in (-2,2):
        rail(0,y+j,0,460,.7,5,edge if j>0 else iron)
for i in range(16):
    x = i*28.75-230
    member((x,152 if i%2 else 172,0),(x+28.75,172 if i%2 else 152,0),2,2,steel,(0,0,1))
    if i%2:
        rail(x,154,0,6,7,2.2,iron)
kit('Purlins', 1, [(x,0,0) for x in range(-216,217,36)])
rail(0,178,250,2.5,5,500,steel)
rail(0,150,250,2.2,2.2,500,steel)
kit('Deck', 1, [(0,0,z) for z in range(5,500,10)])
rail(0,181,0,460,2,10,'96785d')
rail(0,179.8,-4.6,460,.55,.8,'685546')
kit('Pendant', 1, [(x,0,z) for x in (-133,0,133) for z in range(58,500,96)])
for x in (-16,16):
    rail(x,164,0,.55,32,.55,iron)
rail(0,147,0,43,2.5,9,steel,.6)
loft((-22,0,0),(22,0,0),[(146,-5),(146,5),(143,7),(143,-7)],'d8b797',(0,1,0))
rail(0,143,0,42,1.1,11,'fff1cf',.4)
kit('Entry trim', 1, [(0,0,500)])
rail(0,2,0,460,4,2,steel)


# The exported floor is a single quad. UVs run from top left clockwise
# for all five finish surfaces. No second court is constructed at runtime.
C, V, R = json.loads(subprocess.check_output(['node','-e',"""
const fs=require('fs'),vm=require('vm');
const code=['namespace','court','visuals','venues'].map(k=>fs.readFileSync('src/config/'+k+'.js','utf8')).join('\\n');
console.log(JSON.stringify(vm.runInNewContext(code+';[WGN.court,WGN.visuals,WGN.venues.rec]')));
"""],cwd=Path(__file__).resolve().parents[2]))
s = sin(radians(V['pitchDeg']))
y0 = R['wall']['y']
cx = C['W']/2
rh = V['rimH']
rz = (C['hoop']['y'] + rh*cos(radians(V['pitchDeg'])) - y0)/s
bz = rz-11


def quad(points, color):
    i = len(verts)
    verts.extend((x,-z,y) for x,y,z in points)
    faces.append([i,i+1,i+2,i+3])
    colors.append(color)


def surface(name, points, col, layer=0):
    kit(name,layer,[(0,0,0)])
    quad(points,col)


surface('Maple',[(-230,0,0),(230,0,0),(230,0,500),(-230,0,500)], R['floor']['maple'][1:])
for name,x,z,u,w in [('Baseline',-230,0,230,0),('Windows',-230,500,-230,0),
                      ('Bench wall',230,0,230,500),('Entry',230,500,-230,500)]:
    h = R['wall']['h']
    surface(name,[(x,h,z),(u,h,w),(u,0,w),(x,0,z)], R['wall']['block'][1:],int(name=='Entry'))

ink = R['paint']['line'][1:]
half = R['paint']['lineW']/2


def stripe(x1,y1,x2,y2):
    quad([(x-cx,.04,(y-y0)/s) for x,y in [(x1,y1),(x1,y2),(x2,y2),(x2,y1)]], ink)


lines = C['lines']
for name in ['outer','lane']:
    kit(name,0,[(0,0,0)])
    x,y,w,h = lines[name]
    for t in (y,y+h):
        stripe(x-half,t-half,x+w+half,t+half)
    for t in (x,x+w):
        stripe(t-half,y+half,t+half,y+h-half)
kit('Lane ticks',0,[(0,0,0)])
for d in R['laneHash']['at']:
    n = R['laneHash']['len']
    for t in (x-n,x+w):
        stripe(t,y+d-half,t+n,y+d+half)
for name,center,r,count in [('Arc',C['hoop'],C['arc'],96),('Free throw',lines['ft'],lines['ft']['r'],48)]:
    kit(name,0,[(0,0,0)])
    for j in range(count):
        quad([(center['x']-cx+cos(i*pi/count)*q,.04,(center['y']-y0+sin(i*pi/count)*q)/s)
              for i,q in [(j,r-half),(j+1,r-half),(j+1,r+half),(j,r+half)]], ink)

# 36 x 23 glass, original frame, shooter's square and contact plane.
kit('Glass',0,[(0,rh+9,bz)])
rail(0,0,0,36,23,1.2,'d6e4ec')
kit('Frame',0,[(0,rh+9,bz)])
rail(0,10.7,0,36,1.6,1.8,'faf8eb')
rail(0,-11.1,.3,37,2.8,2.8,'1e3049',.32)
rail(0,1,.85,13,1.1,.4,'fffef6')
for sign in (-1,1):
    rail(sign*17.2,0,0,1.6,23,1.8,'faf8eb')
    rail(sign*6.5,-4,.85,1.1,10,.4,'fffef6')
rail(0,-9,1.4,4,2,2.8,'b94c24')

# Same 18 x 6 ring profile and ten-panel taper as the original gameplay basket.
kit('Rim',0,[(0,rh,rz)])
for i in range(18):
    for j in range(6):
        a,b = i*pi/9,j*pi/3
        radius = 9+1.2*cos(b)
        verts.append((radius*cos(a),-radius*sin(a),1.2*sin(b)))
        faces.append([6*(u%18)+v%6 for u,v in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]])
        colors.append('e0602a')
kit('Net',0,[(0,rh-.5,rz)])
for i in range(10):
    for h,r in [(0,8.6),(-10,5.4)]:
        verts.append((r*sin(i*pi/5),-r*cos(i*pi/5),h))
    a,b = 2*i,(2*i+2)%20
    faces.extend([[a,a+1,b],[b,a+1,b+1]])
    colors.extend(['f3efe6']*2)

def pack():
    # Build real linked Blender meshes. Export only one source mesh per
    # family, plus its translations. Positions quantized to .01 units.
    data = []
    for name,(layer,locations,vs,fs,cs) in parts.items():
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vs, [], fs)
        assert not mesh.validate(), name
        palette = list(dict.fromkeys(cs))
        for key in palette:
            if key not in materials:
                m = materials[key] = bpy.data.materials.new(key)
                m.diffuse_color = [float(int(key[k:k+2],16)/255)**2.2 for k in (0,2,4)] + [1]
            mesh.materials.append(materials[key])
        for poly,key in zip(mesh.polygons,cs):
            poly.material_index = palette.index(key)
        for x,y,z in locations:
            ob = bpy.data.objects.new(name, mesh)
            ob.location = (x,-z,y)
            scene.collection.objects.link(ob)
        if len(fs) == 1:
            uv = mesh.uv_layers.new()
            for i,coord in enumerate([(0,1),(1,1),(1,0),(0,0)]):
                uv.data[i].uv = coord
            mesh.flip_normals()
        mesh.calc_loop_triangles()
        points = [round(t*100) for p in mesh.vertices for t in (p.co.x,p.co.z,-p.co.y)]
        triangles = [n for t in mesh.loop_triangles for n in (*t.vertices,t.material_index)]
        uvs = [0,1,1,1,1,0,0,0] if len(fs)==1 else []
        data.append([name,layer,locations,palette,points,triangles,uvs])
    return data


payload = pack()
path = Path(__file__).resolve().parents[2]/'src/render/rec-room-data.js'
path.write_text('// Generated by tools/art/rec_room.py. One reusable mesh per row.\nWGN.recRoom=[\n' +
                ',\n'.join(json.dumps(row,separators=(',',':')) for row in payload) + '\n];\n')
if '--' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[sys.argv.index('--')+1]).resolve()))
