"""Shared stylized player and modular uniform. Coordinates are local to the original v2 joints.
python3 tools/art/hybrid.py
blender -b --factory-startup --python-exit-code 1 -P tools/art/hybrid.py -- /tmp/Hybrid.blend
"""
import base64
import json
from math import cos, sin, pi
from pathlib import Path
import struct
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
from wgn_body_v2 import RIG, enc, merge, loft_y, loft_z, ellipsoid, _split, to_bl, tris

HAIR_SCALE = (.925, .94, .96)


def rings(rows, n=10, slot='skin', **opts):
    return loft_y(rows, n, lambda a, i: slot, **opts)


def strip(rows, material, reverse=False):
    """Connect equal length rows. Use the same vertices on the two sides of a seam."""
    width = len(rows[0])
    faces = {}
    for j, row in enumerate(rows[1:]):
        assert len(row) == width
        for i in range(width - 1):
            k = j * width + i
            q = (k, k+1, k+width+1, k+width)
            if reverse:
                q = q[::-1]
            faces.setdefault(material(i, j), []).extend([q[:3], (q[0], q[2], q[3])])
    return _split(sum(rows, []), faces, orient=False)


def uniform():
    # Half patterns from front or rear centre to side. The side insert tracks
    # the armhole binding down to the vent in the hem.
    pieces = []
    for sd in (-1, 1):
        for face in (1, -1):
            front = face > 0
            def orient(row):
                return [(sd*x, y, face*z) for x, y, z in row]
            def band(rows, slot):
                pieces.append(strip(list(map(orient, rows)), slot, sd != face))
            # A fuller breast, tapered waist, and raised side vent keep the
            # silhouette from reading as a single flat-sided box. The trim
            # shares the exact panel edge instead of sitting on top.
            panels = []
            for y, w, d, fold in [(2.32,4.56,3.01,.02),(2.52,5.03,3.38,.05),
                                  (3.35,5.15,3.48,.12),
                                  (6.1,4.89,3.26,.12),(8.3,4.93,3.28,.055),
                                  (11.9,5.75,3.63,0)]:
                lift = .72 if y < 3 else .26 if y < 5 else .15
                panels.append([(w*x, y+lift*x*x,
                                d*z+fold*sin(7*x+.51*y)*x*(1-x*x))
                               for x,z in [(0,1),(.25,.975),(.47,.912),(.65,.796),
                                           (.845,.585),(.945,.347),(1,0)]])
            band(panels, lambda i,j:'hem' if j==0 else 'secondary' if i==4 else 'primary')
            # Wide scoop, set-in armhole, narrow coloured piping inside the shoulder.
            edge = [(0,15.44,3.03),(1.22,15.71,2.96),(2.34,16.49,2.64),
                    (3.07,16.21,2.78),(4.43,15.66,2.65),(5.22,15.27,2.41),(5.75,12.05,0)]
            if not front:
                edge = [(0,17.77,2.71),(1.22,17.86,2.62),(2.34,18.1,2.34),
                        (3.07,17.73,2.47),(4.43,16.71,2.36),(5.22,15.85,2.18),(5.75,12.05,0)]
            below = [(x,y-.76,z+.29) for x,y,z in edge[:2]]+[
                (2.73,edge[2][1]-.86,edge[2][2]+.45),(3.37,edge[3][1]-1.3,edge[3][2]+.36),
                (4.47,13.87,2.79),(5.25,12.84,2.06),(5.75,12.05,0)]
            # Last column at the side terminates at a single underarm point.
            band([panels[-1],below,edge],lambda i,j:'secondary' if i==4 or (j==1 and i<2) else 'primary')
            ridge = [(2.5,18.86,0),(3.26,18.43,0),(4.61,17.9,0),(5.42,17.46,0)]
            band([edge[2:6],[(x,y-.52,1.38) for x,y,z in ridge],ridge],
                 lambda i,j:'primary' if i==1 else 'secondary')
    return merge(*pieces)


def body():
    # Hip and knee pivots stay fixed. The higher waistband and separated cuffs
    # expose the lower quadriceps, elongating the visible leg.
    neck = loft_y([(11,5.13,2.7,0),(14,5.42,2.85,0),(15.36,6.62,2.71,-.08),
                  (16.5,6.42,2.47,-.14),(17.4,4.81,2.32,-.13),(18.4,2.77,2.02,-.1),
                  (19.1,1.98,1.88,-.06),(19.76,1.93,1.86,-.13),(21.8,1.84,1.85,-.18)],14,lambda t,i:'skin_shade' if i>=7 and sin(t)>0 else 'skin',caps=(True,True))
    # Let the front follow the curved legs, not a sloped dark central panel.
    # Roll the lower edge inward beneath an almost upright fabric face.
    seat = rings([(4.25,4.18,2.46,0),(2.62,5.05,3.15,0),(1.73,4.92,3.01,0),
                  (-.36,4.97,3.23,-.02),(-.95,4.64,3.08,-.03),
                  (-1.39,3.82,2.36,-.068)],14,'primary',caps=(True,True),
                 yfn=lambda t,i:.38*sin(t)**2 if i>=3 else 0)
    leg = loft_y([(2.33,2.43,2.88,0,-.77),(-.65,2.82,3.25,0,-.69),
                  (-3.37,2.94,3.35,.07,-.24),(-6.72,2.86,3.25,.08,-.04),
                  (-7.19,2.71,3.1,.08,-.04),(-7.22,2.49,2.88,.08,-.04)],
                 20,lambda t,i:'hem' if i==4 else 'secondary' if cos(t)>.82 else 'primary',
                 caps=(True,True), power=2.06,
                 yfn=lambda t,i:(.2*cos(t)+.12*cos(2*t))*(1 if i>=3 else .32),
                 rfn=lambda t,i:1+(.016*sin(3*t+.7)+.01*cos(5*t+i)) if i in (2,3) else 1)
    # The inside of each moving short leg opens into the seat; bring this
    # upper cloth forward instead of showing two isolated cylindrical tubes.
    for slot in ('primary','secondary','hem'):
        v,f=leg[slot]
        leg[slot]=([(x,y,z*(1+.18*max(0,min(1,(y+4)/3))*max(0,min(1,-x/2.7))))
                    for x,y,z in v],f)
    thigh = rings([(-3.6,2.29,2.66,0,-.21),(-7.6,2.08,2.38,.13,-.05),
                   (-9.24,1.69,1.89,.24),(-10.7,1.55,1.74,.22),(-11.85,1.36,1.39,.16)],caps=(False,True))
    calf = rings([(1.14,1.12,1.3,.23),(.32,1.55,1.78,.32),(-1.22,1.55,1.66,.02),
                  (-3.62,2.05,2.19,-.43,.12),(-5.04,1.94,2.05,-.48,.09),(-8,1.23,1.41,-.24),
                  (-10.9,1.01,1.1,-.12)],caps=(True,True))
    sock = rings([(-6.71,1.6,1.76,-.29),(-7.14,1.61,1.75,-.29),(-7.4,1.52,1.66,-.25),
                  (-10.08,1.26,1.32,-.04),(-11.64,1.3,1.38,.05)],10,'sock',caps=(True,True))
    return {
        'jersey': ('spine', False, uniform()), 'torso': ('spine',False,neck),
        'pelvis': ('hips',False,seat), 'shorts': ('hip',True,leg), 'thigh': ('hip',True,thigh),
        'calf': ('knee',True,calf), 'sock': ('knee',True,sock), 'shoe': ('ankle',True,shoe()),
        'arm': ('shoulder',True,arm())
    }


# Shoulder space. The hinge, its support rings and the hand keep the
# previous bind coordinates. Shape the rigid spans on either side.
BEND_SPAN = 1.05
WRIST = -17.45


def arm():
    vertices, faces = [], []

    def loop(row, n=10, reuse=None):
        y,rx,rz,cz,cx = row
        ids=[]
        for i in range(n):
            a=2*pi*i/n
            # The two bevels stop at the sides. On the inside, adjacent
            # panels run directly to the same crease without stacked loops.
            if reuse and 0<i<n/2:
                ids.append(reuse[i])
            else:
                ids.append(len(vertices))
                vertices.append((cx+rx*cos(a),y,cz+rz*sin(a)))
        return ids

    def bridge(top,bottom):
        # Walk both perimeters in angular order, including 10-to-9 joins.
        if len(top)==len(bottom):
            for i,a in enumerate(top):
                j=(i+1)%len(top)
                if top[j]!=bottom[j]:
                    faces.append((a,top[j],bottom[j]))
                if a!=bottom[i]:
                    faces.append((a,bottom[j],bottom[i]))
            return
        i=j=0
        while i<len(top) or j<len(bottom):
            a,b=top[i%len(top)],bottom[j%len(bottom)]
            if (i+1)*len(bottom)<=(j+1)*len(top):
                i+=1
                tri=(a,top[i%len(top)],b)
            else:
                j+=1
                tri=(a,bottom[j%len(bottom)],b)
            if len(set(tri))==3:
                faces.append(tri)

    def cap(ids,row,top):
        c=len(vertices)
        vertices.append((row[4],row[0],row[3]))
        for a,b in zip(ids,ids[1:]+ids[:1]):
            faces.append((c,b,a) if top else (c,a,b))

    def contour(row, roll, drop, rake, bias, n=11):
        # Offset the crown, deltoid insertion and biceps belly around the
        # arm. Oblique sections avoid a horizontal seam at each landmark.
        y,rx,rz,cz,cx=row
        ids=[]
        for i in range(n):
            a=2*pi*i/n+roll
            side,front=cos(a),sin(a)
            height=y-drop*side+rake*front
            depth=rz*front*(1+bias*front)
            ids.append(len(vertices))
            vertices.append((cx+rx*side*(1-.075*front),height,cz+depth))
        return ids

    # (height, radii, centre), turn, outer slope, front slope, fullness
    upper=[
        ((1.79,.63,.88,-.11,-1.71),.04,.12,-.04,0),
        ((1.46,1.36,1.66,-.12,-1.51),.14,.24,-.08,-.025),
        ((.68,2.06,2.24,-.10,-1.33),.22,.31,-.14,-.02),
        ((-.56,2.34,2.45,-.06,-1.19),.12,.38,-.35,.01),
        ((-1.89,2.22,2.29,.01,-1.03),-.07,.62,-.23,.04),
        ((-3.20,1.88,2.02,.06,-.83),-.19,.71,.32,.06),
        ((-4.85,1.82,2.13,.09,-.60),-.09,.30,.48,.09),
        ((-6.27,1.68,1.84,.19,-.43),.10,-.18,.35,.085)]
    rings_top=[contour(*section) for section in upper]
    rings_top.append(loop((-7.46,1.51,1.64,.31,-.32)))
    cap(rings_top[0],upper[0][0],True)
    hinge=loop((-10,1.30,1.415,-.035,0))
    above=loop((-9.15,1.29,1.39,-.04,-.1),reuse=hinge)
    below=loop((-10.85,1.48,1.53,.02,0),reuse=hinge)
    # The front ridge turns toward the thumb as the forearm narrows.
    forearm=[loop((-12.28,1.68,1.75,.13,0),9),
             contour((-13.72,1.54,1.55,.14,.035),.18,-.24,-.38,.065,9),
             contour((-15.88,1.12,1.225,.075,.02),.26,-.19,-.27,.04,9)]
    palm=[(WRIST,.96,1.11,.07,0),(-18.26,.94,1.22,.07,0),(-19.16,1,1.7,.15,-.03),
          (-20.36,.94,1.94,.11,-.09),(-21.12,.77,1.83,.08,-.17),(-21.64,.56,1.56,.04,-.28)]
    loops=rings_top+[above,hinge,below]+forearm+[loop(row) for row in palm]
    for a,b in zip(loops,loops[1:]):
        bridge(a,b)
    cap(loops[-1],palm[-1],False)
    # Fan out from the knuckles, curl the pads inward. The thumb opposes
    # the fingers across the palm without shifting either ball anchor.
    fingers=[]
    for z,tip,r in [(-1.21,-22.92,.41),(-.42,-23.51,.47),(.4,-23.7,.48),(1.2,-23.39,.46)]:
        fingers.append(rings([(-20.94,.64,r,z,-.16),(-21.98,.54,r,z*1.06,-.32),
                              (tip+.34,.42,r*.85,z*1.09,-.83),(tip,.25,r*.54,z*1.08,-1.04)],
                             6,caps=(False,True)))
    thumb=rings([(-18.89,.56,.61,1.04,-.32),(-19.73,.68,.68,1.67,-.55),
                 (-20.51,.55,.55,2.06,-.94),(-21.14,.43,.45,2.16,-1.45),
                 (-21.38,.25,.28,2.09,-1.73)],7,caps=(True,True))
    return merge({'skin':(vertices,faces)},thumb,*fingers)


def shoe():
    # Preserve the original exported -4.28 support plane, with a rolled toe and heel.
    outsole = loft_z([(-3.03,1.54,-4.12,-2.68),(-2.3,1.99,-4.28,-2.65),(.35,1.99,-4.28,-2.79),
                      (3.94,2.21,-4.28,-3.01),(5.81,1.91,-4.23,-3.05),(6.57,1.32,-3.94,-3.15)],
                     12,lambda a,i:'sole',power=5)
    vamp = loft_z([(-2.95,1.38,-3.05,.27),(-1.89,1.9,-3,1.23),(-.43,1.91,-3.16,1.37),
                   (1,1.82,-3.29,.42),(2.83,2.02,-3.43,-.94),(4.17,2.13,-3.49,-1.9),
                   (5.92,1.76,-3.48,-2.39),(6.46,1.2,-3.39,-2.78)],12,
                  lambda t,i:'secondary' if ((1<=i<=3 and abs(cos(t))>.85 and -.65<sin(t)<.5)
                                             or (2<=i<=4 and sin(t)>.84)) else 'primary')
    laces = [ellipsoid((0,y,z),(.97,.114,.15),'secondary',6,3,32)
             for y,z in [(.45,1.06),(-.16,1.84),(-.745,2.63),(-1.29,3.37)]]
    return merge(outsole,vamp,*laces)

def head():
    # Horizontal sections run from the centre of the face to the nape.
    # The face has a squared chin, cheek plane and recessed temples. Keep the
    # crown envelope inside the original modular caps, including the open braids.
    sections = [
        (-3.76,1.64,2.69,.65),(-3.52,1.94,2.74,1.38),(-2.76,2.48,2.66,2.23),
        (-1.92,2.61,2.61,2.76),(-.63,2.89,2.56,3.26),(.41,2.91,2.35,3.35),
        (1.34,2.94,2.49,3.34),(2.4,2.8,2.37,3.21),(3.1,2.46,2.21,2.76),
        (3.55,1.9,1.92,2.04),(3.82,1.08,1.24,1.25),(3.89,.34,.41,.47)]
    skull = []
    for y,w,f,b in sections:
        half = [(0,y,f),(.23*w,y,f-.025),(.53*w,y,f-.13),(.78*w,y,f-.42),
                (.95*w,y,.53*f),(w,y,.08),(.98*w,y,-.36*b),(.84*w,y,-.73*b),
                (.53*w,y,-.94*b),(0,y,-b)]
        if y < -2.8:
            half = [(x,h+(-2.8-y)*1.12*max(0,1-z/f)**1.35,z) for x,h,z in half]
        skull.append(half+[(-x,h,z) for x,h,z in half[-2::-1]])
    pieces = [strip(skull,lambda i,j:'skin')]
    for j in (0,-1):
        row = skull[j][:-1]
        pieces.append(_split(row,{'skin':[(0,i,i+1) if j else (0,i+1,i) for i in range(1,len(row)-1)]},False))

    def depth(x,y):
        # Project small reliefs onto the same front planes as the cheek mesh.
        for low,high in zip(skull,skull[1:]):
            if low[0][1]<=y<=high[0][1]:
                f=(y-low[0][1])/(high[0][1]-low[0][1])
                row=[(a[0]*(1-f)+b[0]*f,a[2]*(1-f)+b[2]*f) for a,b in zip(low,high)]
                for (u,z),(v,d) in zip(row,row[1:]):
                    if u<=abs(x)<=v:
                        return z+(d-z)*(abs(x)-u)/(v-u)
        raise ValueError((x,y))

    def patch(outline,slot,lift,bulge=0):
        # Convex, front-facing patch with a lifted centre and no back shell.
        x=sum(p[0] for p in outline)/len(outline)
        y=sum(p[1] for p in outline)/len(outline)
        v=[(x,y,depth(x,y)+lift+bulge)]+[(a,b,depth(a,b)+lift) for a,b in outline]
        t=[]
        for i,(a,b) in enumerate(outline):
            c,d=outline[(i+1)%len(outline)]
            face=(0,i+1,1+(i+1)%len(outline))
            t.append(face if (a-x)*(d-y)>(b-y)*(c-x) else face[::-1])
        pieces.append({slot:(v,t)})

    def ribbon(samples,slot,lift):
        rows=[[(x,y+sign*w,depth(x,y+sign*w)+lift) for x,y,w in samples] for sign in (-1,1)]
        pieces.append(strip(rows,lambda i,j:slot,rows[0][0][0]>rows[0][-1][0]))

    for sd in (1,-1):
        def side(points):
            return [(x*sd,y) for x,y in points]
        # One shallow, tapered ear, tucked into the temple.
        pieces.append(rings([(.61,.21,.22,.04,sd*2.94),(.41,.49,.43,.08,sd*2.96),
                             (-.04,.57,.51,.11,sd*2.94),(-.62,.49,.44,.12,sd*2.87),
                             (-1.02,.32,.32,.14,sd*2.79),(-1.1,.17,.2,.14,sd*2.77)],
                            9,caps=(True,True)))
        patch(side([(.38,.33),(.63,.67),(1.15,.78),(1.69,.74),(2.02,.56),
                    (1.73,.218),(1.35,.104),(.89,.09),(.56,.17)]),'sclera',.065,.044)
        def pupil(x,y,rx,ry,slot,lift):
            patch(side([(x+rx*cos(i*pi/6),y+ry*sin(i*pi/6)) for i in range(12)]),slot,lift,.018)
        pupil(1.15,.447,.378,.36,'eye',.133)
        pupil(1.14,.422,.259,.306,'iris',.168)
        pupil(1.14,.468,.178,.232,'eye',.197)
        pupil(1.14-sd*.115,.565,.084,.09,'glint',.238)
        ribbon([(sd*x,y,w) for x,y,w in [(.38,.34,.012),(.62,.626,.047),(1.12,.746,.061),
                                          (1.68,.73,.06),(2.09,.563,.016)]],'brow',.182)
        patch(side([(.37,1.016),(.44,1.413),(1.77,1.614),(2.18,1.264),
                    (1.7,1.324),(.52,1.02)]),'brow',.103,.057)
        # Nose bridge shares the brow ridge, widening into the nostril wings.
        sidewall=[[(0,1.15,2.52),(.29,1.15,2.45),(.38,1.15,2.38)],
                  [(0,.19,2.88),(.223,.19,2.74),(.396,.19,2.29)],
                  [(0,-.645,3.71),(.37,-.67,3.52),(.63,-.75,2.79)],
                  [(0,-.97,3.39),(.42,-.93,3.18),(.61,-.93,2.74)],
                  [(0,-1.1,2.51),(.33,-1.01,2.48),(.52,-.96,2.45)]]
        pieces.append(strip([[(sd*x,y,z) for x,y,z in row] for row in sidewall],
                            lambda i,j:'skin_shade' if j==3 else 'skin',sd==1))
        pieces.append(ellipsoid((sd*.395,-.922,3.173),(.128,.059,.081),'mouth',6,3))
    # Slightly asymmetric smile and the lower lip catching the key light.
    ribbon([(-1.12,-1.78,.008),(-.61,-1.83,.078),(-.19,-1.84,.115),(0,-1.89,.085),
            (.27,-1.83,.105),(.72,-1.81,.065),(1.14,-1.63,.01)],'skin_shade',.073)
    ribbon([(-.86,-1.96,.01),(-.45,-2.08,.121),(.07,-2.12,.137),(.57,-2.05,.084),
            (.93,-1.85,.009)],'lip',.08)
    ribbon([(-1.12,-1.77,.012),(-1,-1.86,.061),(-.53,-1.93,.059),(-.08,-1.94,.046),
            (.54,-1.9,.061),(.97,-1.8,.067),(1.19,-1.55,.013)],'mouth',.123)
    ribbon([(-.62,-2.33,.012),(-.05,-2.39,.071),(.57,-2.31,.016)],'skin_shade',.043)
    return merge(*pieces)


def taper():
    # Fitted undercut behind closed hairstyles. Attach it on the socket, with
    # the same scale as the original caps. The braided style keeps open channels.
    def edge(t,i):
        f=sin(t)
        return (1.26*max(0,f)**.36 - 2.13*max(0,-f)**.78)*[1,.96,.34,0,0][i]
    return loft_y([(1.33,3.04,2.91,-.49),(1.46,3.32,3.23,-.55),
                   (2.49,3.27,3.24,-.46),(3.34,2.9,2.95,-.25),(4.05,1.85,2.08,-.09)],
                  20,lambda a,i:'hair',power=3.06,yfn=edge,caps=(False,True))


def curls():
    # Chunky overlapping coils, with shorter curls above the tapered sides.
    locks=[]
    for j,(count,rx,rz,y,size) in enumerate([(15,3.04,2.8,3.32,.896),
                                              (11,2.37,2.21,4.27,1.02),(6,1.23,1.26,4.84,.95),(1,0,0,5.19,.77)]):
        for i in range(count):
            a=2*pi*(i+.37*j)/count
            r=size*(1+.11*sin(13*a+2*j))
            locks.append(ellipsoid((rx*sin(a),y+.19*sin(i*5+j)-.12*cos(a),rz*cos(a)-.18),
                                   (r,r*1.04,r*1.12),'hair',7,5,19*sin(a)))
    # One lower leading curl breaks the line across the forehead.
    locks.append(ellipsoid((-.68,2.9,2.79),(.79,.78,.96),'hair',7,5,18))
    return merge(*locks)


def clean(mesh):
    # Drop collapsed loft poles and zero-area triangles at quantized seams.
    for slot,(vertices,faces) in mesh.items():
        def valid(face):
            a,b,c = [[round(100*x) for x in vertices[k]] for k in face]
            u,v = [[p-q for p,q in zip(t,a)] for t in (b,c)]
            return any(u[i]*v[i-1]!=u[i-1]*v[i] for i in range(3))
        mesh[slot] = vertices,[t for t in faces if valid(t)]
    return mesh


def hand_start(mesh):
    v,f=mesh['skin']
    return next(i for i,t in enumerate(f) if all(v[k][1]<=WRIST for k in t))


def export():
    parts = body()
    face = clean(head())
    data = {'parts':{name:{'group':group,'mirror':mirror,'slots':enc(clean(mesh))}
                     for name,(group,mirror,mesh) in parts.items()},
            'elbowY':RIG['elbow'][1],'bendSpan':BEND_SPAN,'handStart':3*hand_start(parts['arm'][2]),
            'face':enc(face),'taper':enc(clean(taper()))['hair'],'curls':enc(clean(curls()))['hair'],'hairScale':HAIR_SCALE,
            'number':{'size':7.2,'y':10.12,'zFront':3.74,'zBack':-3.74}}
    path = ROOT/'src/render/hybrid-data.js'
    path.write_text('// Generated by tools/art/hybrid.py\nWGN.hybridData='+json.dumps(data,separators=(',',':'))+';\n')
    print('Body',sum(tris(g)*(2 if m else 1) for _,m,g in parts.values()),'face',tris(face),'bytes',path.stat().st_size)
    if '--' in sys.argv:
        save_blend(parts,face,Path(sys.argv[sys.argv.index('--')+1]).resolve())


def decode(encoded):
    return [list(struct.iter_unpack(fmt,base64.b64decode(blob)))
            for fmt,blob in zip(('<hhh','<HHH'),encoded)]


def save_blend(parts,face,path):
    """Editable, joint-local rest model with alternate hair objects hidden."""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    colors=dict(primary='2f63d6',secondary='f3efe4',sock='f3ecdc',sole='f2e9d8',
                skin='b07448',skin_shade='825635',eye='1d1715',iris='5c3c25',
                sclera='efe6da',glint='efe6da',mouth='412b1b',lip='c98452',
                hair='2a211d',brow='1a1412',hem='214596')
    mats={}
    for name,hexcode in colors.items():
        m=bpy.data.materials.new(name)
        rgb=[int(hexcode[i:i+2],16)/255 for i in (0,2,4)]
        m.diffuse_color=tuple(((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in rgb)+(1,)
        m.roughness=.84
        mats[name]=m

    def place(name,parent,origin=(0,0,0),data=None):
        obj=bpy.data.objects.new(name,data)
        scene.collection.objects.link(obj)
        obj.parent=parent
        obj.location=to_bl(origin)
        if data is None:
            obj.empty_display_size=.42
        return obj

    root=place('root',None)
    hips=place('hips',root,RIG['hips'])
    spine=place('spine',hips)
    skull=place('head',spine,RIG['head'])
    socket=place('hairSocket',skull)
    groups={'hips':hips,'spine':spine}
    for sign,tag in [(1,'.L'),(-1,'.R')]:
        parent=hips
        for joint in ('hip','knee','ankle','shoulder','elbow','hand'):
            x,y,z=RIG[joint]
            if joint=='shoulder':
                parent=spine
            parent=place(joint+tag,parent,(sign*x,y,z))
            groups[joint+tag]=parent

    def mesh(name,geo,parent,sign=1):
        vs,fs,ids=[],[],[]
        for j,(key,(v,t)) in enumerate(geo.items()):
            off=len(vs)
            vs.extend(to_bl((sign*x,y,z)) for x,y,z in v)
            fs.extend(tuple(off+i for i in (tri if sign>0 else tri[::-1])) for tri in t)
            ids.extend([j]*len(t))
        data=bpy.data.meshes.new(name)
        data.from_pydata(vs,[],fs)
        for key in geo:
            data.materials.append(mats[key])
        for poly,slot in zip(data.polygons,ids):
            poly.material_index=slot
        data.update()
        return place(name,parent,data=data)

    for name,(joint,paired,geo) in parts.items():
        if paired:
            for sign,tag in [(1,'.L'),(-1,'.R')]:
                obj=mesh(name+'Mesh'+tag,geo,groups[joint+tag],sign)
                if name=='arm':
                    weights=[obj.vertex_groups.new(name=g+tag) for g in ('shoulder','bend','elbow','crease')]
                    for i,(_,y,z) in enumerate(geo['skin'][0]):
                        span=BEND_SPAN+1.8*max(0,min(1,(z-.85)/.85))
                        t=max(-1,min(1,(RIG['elbow'][1]-y)/span))
                        crease=1 if abs(t)<.001 and z>0 else 0
                        for group,w in zip(weights,(max(0,-t),1-abs(t)-crease,max(0,t),crease)):
                            if w>0:
                                group.add([i],w,'REPLACE')
                    # Runtime normals additionally preserve selected planes.
                    for poly in obj.data.polygons:
                        poly.use_smooth=True
        else:
            mesh(name+'Mesh',geo,groups[joint])
    mesh('expression',face,skull)

    def read(name,key):
        s=(ROOT/'src/render'/name).read_text()
        return json.loads(s.split('WGN.'+key+'=')[1].strip().rstrip(';'))
    options=read('hair-v2-data.js','bodyV2Hair')
    options['crop']=read('body-v2-data.js','bodyV2Data')['heads']['crop']['hair']
    options['curls']=enc(clean(curls()))['hair']
    for style,encoded in options.items():
        v,t=decode(encoded)
        geo={'hair':([(x/100,y/100,z/100) for x,y,z in v],t)}
        if style!='cornrows':
            geo=merge(geo,clean(taper()))
        obj=mesh('hair.'+style,geo,socket)
        obj.scale=HAIR_SCALE[0],HAIR_SCALE[2],HAIR_SCALE[1]
        obj.hide_render=style!='curls'
        obj.hide_set(obj.hide_render)
    for side in (1,-1):
        label=bpy.data.curves.new('Jersey number','FONT')
        label.body='5'
        label.size=4.45
        label.align_x=label.align_y='CENTER'
        label.materials.append(mats['secondary'])
        obj=place('number.'+('front' if side==1 else 'back'),spine,
                  (0,10.12 if side==1 else 10.72,side*3.74),label)
        obj.rotation_euler=(pi/2,0,0 if side==1 else pi)
    root.scale=(1.2,)*3
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.color_type='MATERIAL'
            space.region_3d.view_location=(0,0,33)
            space.region_3d.view_distance=98
    bpy.ops.wm.save_as_mainfile(filepath=str(path))


if __name__ == '__main__':
    export()
