# Run with Blender to reproduce the faceted head and export inline Three.js geometry.
import bpy, bmesh, json, math
from pathlib import Path
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.mesh.primitive_cube_add(size=1)
head=bpy.context.object
head.name='Neutral head'
for v in head.data.vertices:
    v.co.x *= 6.6 * (.86 if v.co.z < 0 else 1)
    v.co.y *= 7 * (.86 if v.co.z < 0 else 1)
    v.co.z *= 8
bpy.context.view_layer.objects.active=head
mod=head.modifiers.new('Temples and jaw', 'BEVEL')
mod.width=0.72
mod.segments=2
mod.affect='EDGES'
bpy.ops.object.modifier_apply(modifier=mod.name)
head.data.calc_loop_triangles()
points=[]
for tri in head.data.loop_triangles:
    for index in reversed(tri.vertices):
        v=head.data.vertices[index].co
        points.extend(round(x,4) for x in (v.x,v.z,v.y))
Path('/tmp/wgn-head-vertices.json').write_text(json.dumps(points,separators=(',',':')))


# Subdivide the existing surface and clip it to a continuous hairline.
# Positive Y is the face. The hairline drops in front of the ears, rises
# around them, then slopes down the back to the nape.
bm=bmesh.new()
bm.from_mesh(head.data)
bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=8, use_grid_fill=True)
bmesh.ops.triangulate(bm, faces=list(bm.faces))
bm.normal_update()
def boundary(v):
    x,y=v.x,v.y
    if y > 2.6 and abs(x)<2.3:
        return 2.0
    if y > 1.35:
        return -0.35
    if y > -1.0:
        return 1.1
    if y > -2.0:
        return 0.15
    return -1.6
def clip(poly, shift):
    result=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        da=a.z-boundary(a)-shift
        db=b.z-boundary(b)-shift
        if da >= 0: result.append(a)
        if (da>=0)!=(db>=0):
            result.append(a.lerp(b,da/(da-db)))
    return result
all_verts=[]; all_faces=[]; taper_verts=[]; taper_faces=[]
for face in bm.faces:
    poly=clip([v.co.copy() for v in face.verts],0)
    if len(poly)<3: continue
    start=len(all_verts)
    for v in poly:
        all_verts.append(v+face.normal*.025)
    all_faces.append(tuple(range(start,start+len(poly))))
    # A lightly tinted underlay continues below the dense hair edge.
    fade=clip([v.co.copy() for v in face.verts],-.32)
    if len(fade)>=3:
        start=len(taper_verts)
        for v in fade:
            taper_verts.append(v+face.normal*.013)
        taper_faces.append(tuple(range(start,start+len(fade))))
bm.free()
mesh=bpy.data.meshes.new('Buzz mesh')
mesh.from_pydata(all_verts,[],all_faces)
mesh.update()
hair=bpy.data.objects.new('Buzz scalp',mesh)
bpy.context.collection.objects.link(hair)
mesh.calc_loop_triangles()
points=[]
for tri in mesh.loop_triangles:
    for index in reversed(tri.vertices):
        v=mesh.vertices[index].co
        points.extend(round(x,4) for x in (v.x,v.z,v.y))
Path('/tmp/wgn-buzz-vertices.json').write_text(json.dumps(points,separators=(',',':')))

fade_mesh=bpy.data.meshes.new('Buzz taper mesh')
fade_mesh.from_pydata(taper_verts,[],taper_faces)
fade_mesh.update()
fade=bpy.data.objects.new('Buzz taper',fade_mesh)
bpy.context.collection.objects.link(fade)
fade_mesh.calc_loop_triangles()
points=[]
for tri in fade_mesh.loop_triangles:
    for index in reversed(tri.vertices):
        v=fade_mesh.vertices[index].co
        points.extend(round(x,4) for x in (v.x,v.z,v.y))
Path('/tmp/wgn-buzz-taper.json').write_text(json.dumps(points,separators=(',',':')))
