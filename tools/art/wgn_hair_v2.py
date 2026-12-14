"""Socket-local hair for the approved round head. +Y up, +Z forward.
python3 tools/art/wgn_hair_v2.py --js src/render/hair-v2-data.js
Optional Blender inspection: run in background with --glb hair.glb after --.
"""
import argparse
import json
import sys
from math import cos, sin, pi, sqrt
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from wgn_body_v2 import enc, merge, loft_y, tris, to_bl


def cross(a, b):
    x, y, z = a
    u, v, w = b
    return y*w-z*v, z*u-x*w, x*v-y*u


def unit(v):
    d = sqrt(sum(x*x for x in v))
    return tuple(x/d for x in v)


def lock(path, facets=7, axis=(1, 0, 0)):
    """Sweep a tapered lock through (x,y,z,r) samples with a transported frame."""
    vertices, faces = [], []
    for i, (x, y, z, radius) in enumerate(path):
        a, b = path[max(0, i-1)], path[min(i+1, len(path)-1)]
        tangent = unit([b[j]-a[j] for j in range(3)])
        normal = unit(cross(tangent, axis))
        axis = cross(normal, tangent)
        for j in range(facets):
            t = 2*pi*j/facets
            vertices.append(tuple(v+radius*(cos(t)*axis[k]+sin(t)*normal[k])
                                  for k, v in enumerate((x, y, z))))
            if i:
                p, q = (i-1)*facets+j, (i-1)*facets+(j+1)%facets
                faces.extend([(p, q, q+facets), (p, q+facets, p+facets)])
    last = len(vertices)-facets
    for j in range(1, facets-1):
        faces.extend([(0, j+1, j), (last, last+j, last+j+1)])
    return {'hair': (vertices, faces)}


def crown(flat=False):
    # Fit the front hairline above the brows. The temples recede toward the nape.
    rings = [(1.5, 3.05, 2.88, -.55), (1.85, 3.29, 3.14, -.49),
             (2.55, 3.24, 3.15, -.43)]
    if flat:
        rings += [(4.58, 3.53, 3.39, -.33), (5.05, 3.28, 3.2, -.33)]
    else:
        rings += [(3.29, 2.81, 2.85, -.23), (3.94, 2.02, 2.04, -.14),
                  (4.24, .91, .96, -.11)]
    def edge(t, i):
        f = sin(t)
        return (1.04*max(f, 0)**.55 - 1.92*max(-f, 0)**1.4) * (1, .94, .38, 0, 0, 0)[i]
    return loft_y(rings, 20, lambda t, i: 'hair', (False, True),
                  power=3.85 if flat else 3.1, yfn=edge)


def cornrows():
    # Five raised bands, separated by open scalp. Outer rows hug the temples.
    paths = [[(0, 2.56, 2.44, .35), (0, 3.41, 2.21, .52), (0, 4.03, 1.46, .54),
              (0, 4.26, .26, .53), (0, 4.22, -1.18, .53), (0, 3.92, -2.2, .51),
              (0, 3.1, -2.98, .5), (0, 1.97, -3.45, .48), (0, .66, -3.61, .41),
              (0, -.79, -3.44, .28), (0, -1.14, -3.05, .16)]]
    for s in (-1, 1):
        for row in [
            [(1.31, 2.54, 2.35, .36), (1.39, 3.37, 2.1, .51), (1.45, 3.96, 1.09, .51),
             (1.5, 4.08, -.15, .52), (1.47, 3.94, -1.5, .51), (1.42, 3.31, -2.61, .5),
             (1.36, 2.26, -3.19, .48), (1.27, .76, -3.5, .42), (1.1, -.62, -3.32, .31),
             (.98, -1.04, -3.04, .16)],
            [(2.39, 2.43, 2.13, .32), (2.63, 2.96, 1.72, .46), (2.8, 3.21, .68, .5),
             (2.85, 3.18, -.67, .52), (2.78, 2.97, -1.69, .5), (2.64, 2.21, -2.46, .46),
             (2.51, 1.22, -2.92, .42), (2.27, -.24, -3.05, .36), (2, -.81, -2.78, .19)]]:
            paths.append([(s*x, y, z, r) for x, y, z, r in row])
    return merge(*(lock([(x, y-.08, z, r*1.09) for x, y, z, r in p], 8) for p in paths))


def locs():
    pieces = [crown()]
    # Blunt ends at varied heights. Keep the front clear of the eyes.
    for i in range(15):
        a = (i+.24)*2*pi/15
        x, z = sin(a), cos(a)
        bottom = 2.14*max(z, 0)**2 - .92*max(-z, 0) + .29*sin(7*a)
        def point(rad, y, width, sweep=0):
            return (x*rad+z*sweep, y, z*rad-.36-x*sweep, width)
        pieces.append(lock([point(.42, 4.02, .48, -.25), point(1.65, 4.61+.21*sin(4*a), .72, .12),
                            point(2.97, 4.04+.28*cos(5*a), .67, .32),
                            point(3.68, 3.04+.27*sin(3*a), .63, .29),
                            point(3.91, bottom+.42, .57, .03), point(3.83, bottom, .43, -.11)],
                           7, (z, 0, -x)))
    return merge(*pieces)


def hawk():
    # Narrow, raked central crest with shorter blades to either side.
    # Low wedge under the crest tapers into the temples.
    pieces = [loft_y([(2.56, 2.55, 2.62, -.12), (2.93, 2.82, 2.64, -.14),
                      (3.69, 1.94, 2.01, -.14), (4.15, 1.35, 1.54, -.1)],
                     16, lambda t, i: 'hair', (False, True), power=2.8)]
    for side in (-1, 0, 1):
        drop = .84*abs(side)
        pieces.append(lock([(side*.79, 2.48, 2.39, .38), (side*.97, 3.58, 2.04, .71),
                            (side*1.03, 5.51-drop, 1.1, .71), (side*.95, 5.01-drop, -.55, .75),
                            (side*.75, 4.33-drop*.6, -2.07, .68), (side*.55, 2.96, -3.18, .51),
                            (side*.28, .35, -3.42, .23)], 6))
    for s in (-1, 1):
        pieces.append(lock([(1.48*s, 2.48, 2.12, .29), (1.57*s, 3.44, 1.3, .54),
                            (1.6*s, 3.48, -.22, .62), (1.34*s, 3.38, -1.97, .53),
                            (.87*s, 2.06, -3.05, .32)], 6))
    return merge(*pieces)


def sweep():
    """One continuous quiff, with a recessed part and a low right temple."""
    # Sections from the tapered side across the part to the overhanging tip.
    # x, crown height, front depth, front hairline, back depth, nape height
    sections = [
        (-3.16, 2.75, 1.12, 2.15, -1.51, 1.76),
        (-2.88, 3.48, 1.95, 2.34, -2.32, 1.59),
        (-2.31, 4.27, 2.51, 2.56, -3.04, 1.41),
        (-1.97, 4.09, 2.53, 2.51, -3.31, 1.29),  # closed crease, no scalp gap
        (-1.62, 4.64, 2.84, 2.58, -3.41, 1.19),
        (-.72, 5.06, 3.18, 2.66, -3.43, 1.12),
        (.48, 5.41, 3.46, 2.88, -3.46, 1.13),
        (1.63, 5.34, 3.65, 2.79, -3.21, 1.36),
        (2.62, 4.86, 3.58, 2.12, -2.58, 1.58),
        (3.42, 4.02, 3.14, 1.27, -1.46, 1.65),
        (3.98, 2.99, 2.64, 1.09, -.15, 1.61),
        (4.08, 2.07, 2.12, 1.25, 1.11, 1.57),
    ]
    vertices, faces = [], []
    for x, top, front, brow, back, nape in sections:
        # Broad facets run across the swoop. Shift the highest point forward
        # as the fringe rolls toward the temple, away from the narrow part.
        span = front - back
        crest = back + span * (.58 + .035*x)
        rise = top - brow
        fall = top - nape
        ring = [(brow, front-.13*span), (brow+.22*rise, front),
                (brow+.59*rise, front-.025*span), (top-.13*rise, front-.14*span),
                (top, crest), (top-.07*fall, back+.34*span),
                (top-.27*fall, back+.13*span), (top-.59*fall, back+.025*span),
                (nape, back), (nape-.06*fall, back+.17*span),
                ((nape+brow)/2-.22, back+.52*span)]
        vertices.extend((x, y, z) for y, z in ring)
    n = len(ring)
    for k in range(len(sections)-1):
        for j in range(n):
            a, b = k*n+j, k*n+(j+1)%n
            faces.extend([(a, a+n, b+n), (a, b+n, b)])
    last = len(vertices)-n
    for j in range(1, n-1):
        faces.extend([(0, j, j+1), (last, last+j+1, last+j)])
    return {'hair': (vertices, faces)}


def bun():
    pieces = [crown()]
    for i in range(-2, 3):
        d = abs(i)
        pieces.append(lock([(i*1.02, 2.6, 2.42-.08*d, .27), (i*1.16, 3.49-.18*d, 1.99-.17*d, .56),
                            (i*1.23, 4.31-.39*d, .44, .75), (i*1.14, 4.13-.33*d, -1.36, .68),
                            (i*.57, 3.73, -3.29, .52), (i*.17, 3.62, -3.91, .31)], 7))
    pieces.append(loft_y([(2.82, .84, .86, -4.25), (3.29, 1.4, 1.24, -4.56),
                          (4.58, 1.64, 1.49, -4.57), (5.59, 1.29, 1.21, -4.42),
                          (6.04, .66, .65, -4.24)], 16, lambda t, i: 'hair',
                         (True, True), rfn=lambda t, i: 1+.067*cos(8*t+i*.7)))
    return merge(*pieces)


def export_glb(styles, path):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name, model in styles.items():
        vertices, faces = model['hair']
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(list(map(to_bl, vertices)), [], faces)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.location.x = (len(bpy.context.collection.objects)-1)*10
    bpy.ops.export_scene.gltf(filepath=str(Path(path).resolve()), export_format='GLB')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--js')
    parser.add_argument('--glb')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else None)
    styles = dict(cornrows=cornrows(), flatTop=crown(True), locs=locs(),
                  fauxHawk=hawk(), sideSweep=sweep(), bun=bun())
    print({name: tris(model) for name, model in styles.items()})
    if args.js:
        meshes = {name: enc(model)['hair'] for name, model in styles.items()}
        Path(args.js).write_text("'use strict';\n// Generated by tools/art/wgn_hair_v2.py. Head-local Int16 x100.\n"
                                 + 'WGN.bodyV2Hair=' + json.dumps(meshes, separators=(',', ':')) + ';\n')
    if args.glb:
        export_glb(styles, args.glb)
