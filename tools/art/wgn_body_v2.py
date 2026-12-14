"""Who Got Next: shared player body v2 (editable source). Blender 4.2+/5.x, or plain python3 with `pip install bpy`.

ONE reusable body for all six players, authored per RIG GROUP in that group's local space, so the game's existing
articulated rig (gl3d.js buildPlayer: hips/spine/head/hairSocket, hip/knee/ankle, shoulder/elbow) animates it unchanged.
Left-side parts are authored once for the +x side and mirrored at runtime. Colors are SLOTS, never baked:
  primary   jersey + shorts fabric + shoe uppers         secondary  edging, side stripes, shoe panels + laces
  skin      body skin (per player)                       sock/sole  neutral fixed parts
Head + hair are the approved head prototype (wgn_player_head.py export), unchanged.

Usage:
  python3 wgn_body_v2.py --heads <dir with head_{crop,curls,bald}.json> --js <out body-v2-data.js> [--glb out.glb] [--render out.png]
Axes: authored in three.js axes (x right, y up, z = facing). Blender view conversion: (x, y, z) -> (x, -z, y).
Units: game model units, before VIS.scale (1.2). Joint offsets below are copied from gl3d.js (read-only).
"""
import math, json, sys, base64, struct, os

# ---------------------------------------------------------------- rig (from gl3d.js buildPlayer, read-only)
RIG = {'hips': (0, 26, 0), 'hip': (3.3, 0, 0), 'knee': (0, -11, 0), 'ankle': (0, -11, 0), 'spine': (0, 0, 0),
       'head': (0, 24.2, 0), 'shoulder': (8.1, 15.6, 0), 'elbow': (0, -10, 0), 'hand': (0, -10.4, 0)}
PARENT = {'hips': None, 'hip': 'hips', 'knee': 'hip', 'ankle': 'knee', 'spine': 'hips', 'head': 'spine', 'hairSocket': 'head',
          'shoulder': 'spine', 'elbow': 'shoulder'}

# ---------------------------------------------------------------- shape controls (edit here)
SEG = {'limb': 8, 'torso': 14, 'shorts': 20, 'shoe': 10}
# Bottom to chest, in spine space. The tucked-under first ring and shallow fold
# above it separate the untucked hem from the waistband in the same material.
JERSEY = {'rings': [(.25, 6.25, 3.95, .1), (.42, 7.05, 4.65, .16), (1.0, 7.12, 4.75, .18),
                    (1.7, 6.85, 4.45, .18), (2.65, 7.09, 4.6, .2), (6.0, 6.85, 4.4, .25),
                    (10.6, 7.35, 4.6, .35), (13.6, 7.05, 4.15, .2)]}
TORSO = [(9.5, 5.8, 3.5, 0), (12.6, 6.9, 3.6, 0), (14.8, 7.7, 3.35, -.1), (15.9, 7.35, 3.15, -.2), (17.0, 6.0, 2.95, -.25),
         (18.0, 4.3, 2.65, -.2), (18.9, 2.75, 2.35, -.1), (19.9, 2.35, 2.2, 0), (21.6, 2.2, 2.1, 0)]   # high, sloped traps into a thick neck   # sloped traps into the neck
# Keep the waistband inside the hem when the spine tilts. End the shared
# seat high so each mirrored hip carries its own full leg and inset cuff.
PELVIS = [(3.25, 5.0, 3.05, 0), (.65, 6.22, 3.95, 0), (-.6, 6.38, 4.0, 0),
          (-2.1, 6.55, 3.82, 0), (-3.35, 5.4, 2.85, 0)]
SHORTS_LEG = {'rings': [(.65, 2.85, 3.2, .05, 0), (-1.8, 3.44, 3.92, .06, .14),
                         (-4.1, 3.45, 3.98, .08, .42), (-7.1, 3.32, 3.88, .1, .61),
                         (-8.85, 3.43, 3.95, .1, .72), (-9.5, 3.38, 3.88, .1, .74),
                         (-9.65, 3.04, 3.5, .1, .68)],
              'stripe': 12}   # y, rx, rz, cz, cx ; stripe half-width in degrees on the outer side
THIGH = [(-7.0, 2.7, 2.85, 0), (-10.0, 2.35, 2.45, .1), (-11.6, 2.0, 2.05, .1)]
SHIN = [(1.3, 1.35, 1.4, .25), (.5, 2.2, 2.3, .25), (-2.6, 2.3, 2.55, -.4), (-6.0, 1.75, 1.9, -.1), (-9.6, 1.4, 1.45, 0)]
SOCK = [(-6.2, 1.95, 2.05, -.1), (-6.8, 1.95, 2.05, -.1), (-10.9, 1.65, 1.75, 0)]
SHOE_UPPER = [(-3.5, 2.25, -2.7, 1.7), (-2.1, 2.7, -2.7, 2.1), (-.3, 2.85, -2.7, 1.5), (1.5, 2.95, -2.7, .55),
              (3.6, 3.0, -2.7, -.45), (5.7, 2.85, -2.7, -1.25), (7.3, 2.25, -2.7, -1.85)]   # z, half width, y bottom, y top: high collar
SHOE_SOLE = [(-3.9, 2.5, -4.25, -2.45), (-2.0, 3.05, -4.3, -2.4), (3.0, 3.25, -4.3, -2.45), (6.3, 3.05, -4.3, -2.55), (7.9, 2.3, -4.1, -2.8)]
SHOE = {'panelRings': (2, 5), 'panelBand': .38, 'laceRings': (2, 4)}
UPPER_ARM = [(-1.6, 2.45, 2.55, 0), (-5.0, 2.15, 2.4, .3), (-8.5, 1.7, 1.8, 0), (-10.4, 1.5, 1.55, 0)]
DELTOID = ((0, -1.9, 0), (2.35, 2.45, 2.45))
FOREARM = [(1.0, 1.15, 1.15, 0), (0, 1.65, 1.7, 0), (-2.5, 1.95, 1.85, .1), (-7.0, 1.3, 1.25, 0), (-8.9, 1.1, 1.0, 0)]
HAND = {'palm': [(-8.5, .78, 1.45, 0, -.1), (-10.6, .8, 1.5, .05, -.15), (-11.4, .72, 1.4, .1, -.25), (-12.7, .55, 1.2, .25, -.45)],
        'thumb': ((-.35, -10.0, 1.45), (.5, 1.15, .5), 18)}   # center, radii, tilt deg
NUMBER = {'y': 10.4, 'size': 5.4}

# ---------------------------------------------------------------- geometry helpers (three.js axes)
def _se(c, p):
    return math.copysign(abs(c) ** (2 / p), c)

def loft_y(rings, n, slot, caps=(False, False), power=2.0, yfn=None, rfn=None):
    """Rings along +y: (y, rx, rz, cz[, cx]). slot(theta, ring_i) -> slot name. Returns {slot: (verts, tris)}."""
    V, F = [], []
    for ri, r in enumerate(rings):
        y, rx, rz, cz = r[:4]; cx = r[4] if len(r) > 4 else 0
        for k in range(n):
            th = 2 * math.pi * k / n; s = rfn(th, ri) if rfn else 1
            yy = y + (yfn(th, ri) if yfn else 0)
            V.append((cx + rx * s * _se(math.cos(th), power), yy, cz + rz * s * _se(math.sin(th), power)))
    out = {}
    def add(sl, tri): out.setdefault(sl, []).append(tri)
    for ri in range(len(rings) - 1):
        for k in range(n):
            a, b = ri * n + k, ri * n + (k + 1) % n; c, d = a + n, b + n
            sl = slot(2 * math.pi * (k + .5) / n, ri)
            down = rings[ri + 1][0] < rings[ri][0]
            if down: add(sl, (a, b, d)); add(sl, (a, d, c))
            else: add(sl, (a, d, b)); add(sl, (a, c, d))
    for end, on in zip((0, len(rings) - 1), caps):
        if not on: continue
        ring = rings[end]; cxx = ring[4] if len(ring) > 4 else 0
        ci = len(V); V.append((cxx, ring[0], ring[3])); top = (end == len(rings) - 1) == (rings[-1][0] > rings[0][0])
        for k in range(n):
            a, b = end * n + k, end * n + (k + 1) % n
            add(slot(2 * math.pi * (k + .5) / n, end), (ci, b, a) if top else (ci, a, b))
    return _split(V, out)

def loft_z(rings, n, slot, power=3.2, caps=(True, True)):
    """Shoe-like loft along +z: rings (z, halfWidth, yBottom, yTop); cross-section superellipse in x/y."""
    V, out = [], {}
    for z, w, yb, yt in rings:
        ym, hh = (yb + yt) / 2, (yt - yb) / 2
        for k in range(n):
            th = 2 * math.pi * k / n; V.append((w * _se(math.cos(th), power), ym + hh * _se(math.sin(th), power), z))
    def add(sl, tri): out.setdefault(sl, []).append(tri)
    for ri in range(len(rings) - 1):
        for k in range(n):
            a, b = ri * n + k, ri * n + (k + 1) % n; c, d = a + n, b + n
            sl = slot(2 * math.pi * (k + .5) / n, ri); add(sl, (a, b, d)); add(sl, (a, d, c))
    for end, on in zip((0, len(rings) - 1), caps):
        if not on: continue
        z, w, yb, yt = rings[end]; ci = len(V); V.append((0, (yb + yt) / 2, z))
        for k in range(n):
            a, b = end * n + k, end * n + (k + 1) % n
            add(slot(0, end) if end else slot(math.pi, 0), (ci, b, a) if end == 0 else (ci, a, b))
    return _split(V, out)

def ellipsoid(c, r, slot, u=8, v=6, tilt=0):
    V, out = [], {}
    for j in range(v + 1):
        ph = math.pi * j / v - math.pi / 2
        for k in range(u):
            th = 2 * math.pi * k / u; x, y, z = r[0] * math.cos(ph) * math.cos(th), r[1] * math.sin(ph), r[2] * math.cos(ph) * math.sin(th)
            t = math.radians(tilt); y, z = y * math.cos(t) - z * math.sin(t), y * math.sin(t) + z * math.cos(t)
            V.append((c[0] + x, c[1] + y, c[2] + z))
    tris = []
    for j in range(v):
        for k in range(u):
            a, b = j * u + k, j * u + (k + 1) % u; cc, d = a + u, b + u; tris += [(a, d, b), (a, cc, d)]
    return _split(V, {slot: tris})

def _orient(V, out):
    """Wind every triangle outward from the primitive's centroid (back-face culling stays correct)."""
    c = [sum(v[q] for v in V) / len(V) for q in range(3)]
    for sl, tris in out.items():
        for n, (a, b, d) in enumerate(tris):
            A, B, D = V[a], V[b], V[d]
            u = [B[q] - A[q] for q in range(3)]; w = [D[q] - A[q] for q in range(3)]
            nx = (u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0])
            m = [(A[q] + B[q] + D[q]) / 3 - c[q] for q in range(3)]
            if sum(nx[q] * m[q] for q in range(3)) < 0: tris[n] = (a, d, b)
    return out

def _split(V, out, orient=True):
    if orient: _orient(V, out)
    res = {}
    for sl, tris in out.items():
        used = sorted({i for t in tris for i in t}); m = {o: n for n, o in enumerate(used)}
        res[sl] = ([V[i] for i in used], [tuple(m[i] for i in t) for t in tris])
    return res

def merge(*parts):
    res = {}
    for p in parts:
        for sl, (v, t) in p.items():
            ov, ot = res.setdefault(sl, ([], [])); off = len(ov); ov += v; ot += [(a + off, b + off, c + off) for a, b, c in t]
    return res

# ---------------------------------------------------------------- the parts (group-local, three.js axes)
def jersey_mesh():
    """Scoop the neck between two broad straps that continue over the shoulders."""
    # Six segments per quadrant. Keep the ends of the underarm arcs joined
    # at each side, then carry only columns 2..5 across the shoulder.
    rings = JERSEY['rings'][:-1]  # last guide is only for the existing number planes
    body = loft_y(rings, 24, lambda th, ri: 'primary',
                  rfn=lambda th, ri: 1 + (0, .01, .012, .025, .022, .012, 0)[ri] * math.cos(6 * th + .4 * ri))
    y, rx, rz, cz = rings[-1]
    chest = [(rx * math.sin(i * math.pi / 12), y, rz * math.cos(i * math.pi / 12)) for i in range(7)]
    # Half patterns, centre to armhole. The back sits higher than the front.
    front = [(0, 15.2, 3.25), (1.45, 15.48, 3.16), (2.65, 16.55, 2.86),
             (3.25, 16.32, 2.95), (5.52, 15.5, 2.67), (6.12, 15.3, 2.36), (7.35, 11.5, .15)]
    back = [(0, 17.8, -3.0), (1.45, 17.92, -2.9), (2.65, 18.12, -2.53),
            (3.25, 17.78, -2.7), (5.52, 16.08, -2.66), (6.12, 15.55, -2.42), (7.35, 11.5, .15)]
    shoulder = [(2.9, 18.99, -.15), (3.48, 18.71, -.15), (5.79, 17.47, -.15), (6.44, 17.03, -.15)]
    vertices, faces = [], {'primary': [], 'secondary': []}
    for side in (1, -1):
        for facing, edge in ((1, front), (-1, back)):
            def strip(lower, upper, trim, binding=False):
                start = len(vertices)
                vertices.extend((side * x, y, z) for x, y, z in lower + upper)
                for i in range(len(lower) - 1):
                    a = start + i
                    b = a + len(lower)
                    slot = 'secondary' if i in trim else 'primary'
                    # Split toward the upper outside corner to follow the armhole.
                    for tri in ((a, a + 1, b + 1), (a, b + 1, b)):
                        if binding and i == 2 and tri[-1] == b:
                            slot = 'secondary'  # connect collar to strap
                        faces[slot].append(tri if side == facing else tri[::-1])

            base = [(x, y, cz + facing * z) for x, y, z in chest]
            # Offset the neckline and armhole bindings onto the cloth.
            inset = [(x, y - .59, z + facing * .32) for x, y, z in edge[:2]]
            inset += [(3.05, edge[2][1] - .72, edge[2][2] + facing * .38),
                      (4.21, edge[3][1] - 1.66, edge[3][2] + facing * .32),
                      (5.54, 13.85, facing * 2.99),
                      (6.52, 12.14, facing * 2.13), (7.35, 10.92, .15)]
            strip(base, inset, ())
            strip(inset, edge, (0, 1, 5), binding=True)
            ridge = [(x, y - .47, z + facing * depth)
                     for (x, y, z), depth in zip(shoulder, (1.62, 1.71, 1.56, 1.39))]
            strip(edge[2:6], ridge, (0, 2))
            strip(ridge, shoulder, (0, 2))
    return merge(body, _split(vertices, faces, orient=False))

def build_parts():
    jersey = jersey_mesh()
    torso = loft_y(TORSO, SEG['torso'], lambda th, ri: 'skin', caps=(True, True))
    pelvis = loft_y(PELVIS, SEG['shorts'], lambda th, ri: 'primary', caps=(False, True))
    st = math.radians(SHORTS_LEG['stripe'])
    def legslot(th, ri):
        d = abs(((th + math.pi) % (2 * math.pi)) - math.pi)   # angle from +x (outer side for the +x leg)
        return 'secondary' if d < st else 'primary'
    shorts = loft_y(SHORTS_LEG['rings'], SEG['shorts'], legslot)
    thigh = loft_y(THIGH, SEG['limb'], lambda th, ri: 'skin', caps=(False, True))
    shin = loft_y(SHIN, SEG['limb'], lambda th, ri: 'skin', caps=(True, True))
    sock = loft_y(SOCK, SEG['limb'], lambda th, ri: 'sock', caps=(False, True))
    S = SHOE; nS = SEG['shoe']
    def shoeslot(th, ri):
        c, s = math.cos(th), math.sin(th)
        if S['laceRings'][0] <= ri < S['laceRings'][1] and s > .9: return 'secondary'          # laces strip on top
        if S['panelRings'][0] <= ri < S['panelRings'][1] and abs(c) > .85 and abs(s) < S['panelBand']: return 'secondary'   # mid side panels
        return 'primary'
    upper = loft_z(SHOE_UPPER, nS, shoeslot)
    sole = loft_z(SHOE_SOLE, nS, lambda th, ri: 'sole', power=5)
    ua = merge(ellipsoid(*DELTOID, 'skin'), loft_y(UPPER_ARM, SEG['limb'], lambda th, ri: 'skin', caps=(False, True)))
    fa = loft_y(FOREARM, SEG['limb'], lambda th, ri: 'skin', caps=(True, True))
    hand = merge(loft_y(HAND['palm'], SEG['limb'], lambda th, ri: 'skin', caps=(True, True)), ellipsoid(*HAND['thumb'][:2], 'skin', 6, 4, HAND['thumb'][2]))
    return {  # name: (group, mirrored for the -x side, geometry)
        'jersey': ('spine', False, jersey), 'torso': ('spine', False, torso), 'pelvis': ('hips', False, pelvis),
        'shortsLeg': ('hip', True, shorts), 'thigh': ('hip', True, thigh), 'shin': ('knee', True, shin), 'sock': ('knee', True, sock),
        'shoe': ('ankle', True, merge(upper, sole)), 'upperArm': ('shoulder', True, ua), 'forearm': ('elbow', True, merge(fa, hand)),
    }

def jersey_surface(y, front=True):
    """z of the jersey surface at height y (front or back), for the number planes."""
    R = JERSEY['rings']
    for (y0, _, z0, c0), (y1, _, z1, c1) in zip(R, R[1:]):
        if y0 <= y <= y1:
            t = (y - y0) / (y1 - y0); rz, cz = z0 + (z1 - z0) * t, c0 + (c1 - c0) * t
            return cz + rz if front else cz - rz
    raise ValueError(y)

# ---------------------------------------------------------------- heads (approved prototype export -> indexed)
def load_head(path):
    d = json.load(open(path)); res = {}
    for sl, pts in d['parts'].items():
        idx, V, T = {}, [], []
        for i in range(0, len(pts), 9):
            tri = []
            for j in range(3):
                p = tuple(round(pts[i + 3 * j + q], 2) for q in range(3))
                if p not in idx: idx[p] = len(V); V.append(p)
                tri.append(idx[p])
            if len(set(tri)) == 3: T.append(tuple(tri))
        res[sl] = (V, T)
    return res

# ---------------------------------------------------------------- export: compact base64 Int16 (x100) + Uint16 indices
def enc(geo):
    out = {}
    for sl, (V, T) in geo.items():
        assert len(V) < 65536
        vb = struct.pack('<%dh' % (len(V) * 3), *[int(round(c * 100)) for v in V for c in v])
        ib = struct.pack('<%dH' % (len(T) * 3), *[i for t in T for i in t])
        out[sl] = [base64.b64encode(vb).decode(), base64.b64encode(ib).decode()]
    return out

def tris(geo): return sum(len(t) for v, t in geo.values())

def export_js(path, parts, heads):
    data = {'v': 1, 'units': 'game model units, rig-group local, three.js axes; Int16 x100 positions, Uint16 indices',
            'parts': {k: {'group': g, 'mirror': m, 'slots': enc(geo)} for k, (g, m, geo) in parts.items()},
            'heads': {k: enc(geo) for k, geo in heads.items()},
            'number': {'y': NUMBER['y'], 'size': NUMBER['size'], 'zFront': round(jersey_surface(NUMBER['y']) + .08, 3),
                       'zBack': round(jersey_surface(NUMBER['y'] + .6, False) - .08, 3)},
            'tris': {'body': sum(tris(geo) * (2 if m else 1) for g, m, geo in parts.values()), **{('head_' + k): tris(v) for k, v in heads.items()}}}
    js = ("'use strict';\n// GENERATED by wgn_body_v2.py (editable source). Shared body v2 mesh data: do not hand-edit.\n"
          "WGN.bodyV2Data=" + json.dumps(data, separators=(',', ':')) + ";\n")
    open(path, 'w').write(js); return data['tris'], len(js)

# ---------------------------------------------------------------- Blender: assemble the rest pose for inspection / GLB / render
def to_bl(p): return (p[0], -p[2], p[1])

def build_blender(parts, heads, palette, skin, head='curls', hair='#2a211d', name='player', loc=(0, 0, 0)):
    import bpy, bmesh
    def mat(n, hexcol):
        key = '%s:%s' % (n, hexcol); m = bpy.data.materials.get(key) or bpy.data.materials.new(key)
        h = hexcol.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; c = [((v + .055) / 1.055) ** 2.4 if v > .04045 else v / 12.92 for v in c]
        if hasattr(m, 'use_nodes') and not m.use_nodes: m.use_nodes = True
        b = m.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = .75
        return m
    shade = lambda hx, k: '#' + ''.join('%02x' % max(0, min(255, round(int(hx.lstrip('#')[i:i + 2], 16) * k))) for i in (0, 2, 4))
    colors = {'primary': palette['primary'], 'secondary': palette['secondary'], 'skin': skin, 'sock': '#f3ecdc', 'sole': '#f2e9d8',
              'skin_shade': shade(skin, .88), 'mouth': shade(skin, .55), 'eye': '#1d1715', 'sclera': '#efe6da', 'brow': shade(hair, .62), 'hair': hair}
    E = {}
    def empty(n, parent, off):
        e = bpy.data.objects.new('%s.%s' % (name, n), None); bpy.context.scene.collection.objects.link(e)
        e.location = to_bl(off); e.parent = parent; E[n] = e; return e
    root = empty('root', None, (0, 0, 0)); root.location = loc; root.scale = (1.2,) * 3
    hips = empty('hips', root, RIG['hips']); spine = empty('spine', hips, RIG['spine'])
    head_e = empty('head', spine, RIG['head']); sock_e = empty('hairSocket', head_e, (0, 0, 0))
    side = {}
    for sd, tag in ((1, 'L'), (-1, 'R')):
        hp = empty('hip.' + tag, hips, (sd * RIG['hip'][0], 0, 0)); kn = empty('knee.' + tag, hp, RIG['knee']); an = empty('ankle.' + tag, kn, RIG['ankle'])
        sh = empty('shoulder.' + tag, spine, (sd * RIG['shoulder'][0], RIG['shoulder'][1], 0)); el = empty('elbow.' + tag, sh, RIG['elbow'])
        side[sd] = {'hip': hp, 'knee': kn, 'ankle': an, 'shoulder': sh, 'elbow': el}
    def mesh(n, geo, parent, mirror=False):
        for sl, (V, T) in geo.items():
            me = bpy.data.meshes.new('%s.%s.%s' % (name, n, sl)); bm = bmesh.new()
            vs = [bm.verts.new(to_bl((-v[0] if mirror else v[0], v[1], v[2]))) for v in V]
            for t in T:
                try: bm.faces.new([vs[i] for i in (t[::-1] if mirror else t)])
                except ValueError: pass
            bm.to_mesh(me); bm.free(); me.materials.append(mat(sl, colors[sl]))
            o = bpy.data.objects.new(me.name, me); bpy.context.scene.collection.objects.link(o); o.parent = parent
    for n, (g, mirror, geo) in parts.items():
        if not mirror: mesh(n, geo, {'spine': spine, 'hips': hips}[g])
        else:
            for sd in (1, -1): mesh(n + ('.L' if sd > 0 else '.R'), geo, side[sd][g], sd < 0)
    mesh('head', heads[head], head_e)
    return root

def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    arg = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d
    parts = build_parts(); hd = arg('--heads', '.')
    heads = {k: load_head(os.path.join(hd, 'head_%s.json' % k)) for k in ('crop', 'curls', 'bald')}
    if arg('--js'): print('js', export_js(arg('--js'), parts, heads))
    if arg('--glb') or arg('--render'):
        import bpy
        for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
        PAL = [{'primary': '#2f63d6', 'secondary': '#f3efe4'}, {'primary': '#9e2a3f', 'secondary': '#efc05a'}]
        build_blender(parts, heads, PAL[0], '#b07448', 'curls', name='blueWhite', loc=(-13, 0, 0))
        if arg('--render') or '--both' in argv: build_blender(parts, heads, PAL[1], '#7a4a2c', 'crop', name='burgundyGold', loc=(13, 0, 0))
        if arg('--glb'):
            bpy.ops.export_scene.gltf(filepath=arg('--glb'), export_format='GLB', export_yup=True); print('glb', arg('--glb'))
        if arg('--render'): render(arg('--render'))

def render(path):
    import bpy
    from mathutils import Vector
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48
    try: sc.cycles.use_denoising = True
    except Exception: pass
    sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x, sc.render.resolution_y = 1100, 900; sc.render.film_transparent = False
    w = bpy.data.worlds.new('W'); sc.world = w
    if hasattr(w, 'use_nodes') and not w.use_nodes: w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.32, .3, .3, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
    ld = bpy.data.lights.new('sun', 'SUN'); ld.energy = 3.2; ld.angle = math.radians(4); s = bpy.data.objects.new('sun', ld); sc.collection.objects.link(s)
    s.rotation_euler = (Vector((.5, .9, -.9)) * -1).to_track_quat('-Z', 'Y').to_euler() if False else (math.radians(50), 0, math.radians(-35))
    import bmesh
    me = bpy.data.meshes.new('floor'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=200); bm.to_mesh(me); bm.free()
    fl = bpy.data.objects.new('floor', me); sc.collection.objects.link(fl); m = bpy.data.materials.new('floorm')
    if hasattr(m, 'use_nodes') and not m.use_nodes: m.use_nodes = True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.2, .18, .18, 1); fl.data.materials.append(m)
    cd = bpy.data.cameras.new('cam'); cd.lens = 50; c = bpy.data.objects.new('cam', cd); sc.collection.objects.link(c)
    c.location = (55, -140, 62); c.rotation_euler = (Vector((0, 0, 34)) - c.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = c
    sc.render.filepath = path; bpy.ops.render.render(write_still=True); print('render', path)

if __name__ == '__main__':
    main()
