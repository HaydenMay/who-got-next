"""Twelve hair socket meshes. Run python3 tools/art/hair_collection.py.
Optional editable scene: blender -b -P tools/art/hair_collection.py -- hair.blend
+Y up, +Z forward in the existing socket, same units as wgn_hair_v2.
"""
from math import cos, sin, pi, sqrt
from pathlib import Path
import sys, json
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
from wgn_hair_v2 import lock
from wgn_body_v2 import enc, loft_y, merge, tris, to_bl
from hybrid import taper, head, HAIR_SCALE, clean

ROOT = Path(__file__).resolve().parents[2]
TAU = 2*pi


def rings(rows, n=16, **kw):
    return loft_y(rows, n, lambda t, i: 'hair', (False, True), **kw)


def swept(path, side=1, n=7, axis=(0, 0, 1), depth=1):
    # Elliptic sections, broad at the roots and pinched at the tip.
    v, f = lock(path, n, axis)['hair']
    points=[]
    for i, (x,y,z) in enumerate(v):
        base=path[i//n][2]
        points.append((side*x,y,base+depth*(z-base)))
    return {'hair': (points, f if side==1 else [(a,c,b) for a,b,c in f])}


def waves():
    # Shallow ripples in a close, rounded crown. Carry each wave around the back.
    rows=[(2.62,3.24,3.23,-.40),(2.85,3.24,3.20,-.39),(2.98,3.10,3.10,-.36),
          (3.19,3.08,3.07,-.33),(3.33,2.87,2.92,-.29),(3.55,2.82,2.81,-.25),
          (3.67,2.55,2.55,-.21),(3.87,2.44,2.44,-.19),(3.98,2.09,2.12,-.17),
          (4.14,1.86,1.92,-.15),(4.22,1.38,1.51,-.16),(4.35,1.12,1.15,-.16),
          (4.40,.42,.52,-.16)]
    return rings(rows,24,power=2.78,yfn=lambda a,i:.08*sin(6*a+.18*i)*min(1,i/2,(12-i)/3))


def parted(shag=False):
    # A recessed centre part and broad curtains folding out over the temples.
    parts=[rings([(2.75,3.22,3.26,-.35),(3.41,3.04,3.06,-.27),
                  (4.06,2.34,2.29,-.16),(4.37,1.43,1.47,-.16)])]
    for s in (-1,1):
        for k,(z,h,w) in enumerate([(2.54,.0,1),(1.07,.48,1.05),(-.53,.43,1.05),(-2.10,-.10,.93)]):
            y=3.48+h+.09*s
            end=(4.85 if k==0 else 4.23) if shag else (3.72 if k==0 else 3.36)
            path=[(.23,y-.68,z-.38,.48),(.90,y+.28,z-.06,.89),
                  (1.73,y+.58,z+.08,.91),(2.51,y-.39,z+.08,.88),
                  (2.99,y-1.51,z+.12,.68),(end,y-1.06 if shag else y-1.92,z-.76,.08 if shag else .26)]
            if shag:
                path[-2]=(3.33,y-1.38,z+.14,.65)
                path.insert(-1,(4.26,y-1.56,z-.32,.38))
            path=[(x*w,b-(.13*k*k),d,r) for x,b,d,r in path]
            parts.append(swept(path,s,6 if shag else 9,depth=1.25))
        if shag:
            for i,z in enumerate([.61,-1.39]):
                parts.append(swept([(2.03,3.26,z,.63),(2.92,2.4,z+.28,.93),
                              (3.48,1.15,z,.74),(3.86,.13-i*.46,z-.48,.53),
                              (4.85,.74-i*.48,z-1.14,.08)],s))
                parts.append(swept([(2.22,1.37,z-1.22,.68),(3.14,.42,z-1.07,.88),
                              (3.13,-1.12,z-1.35,.69),(3.86,-1.37,z-2,.09)],s))
    if shag:
        parts.extend(nape(2.74)[1:6])
    return merge(*parts)


def brushback():
    parts=[]
    for k in range(-3,4):
        d=abs(k)/3
        parts.append(lock([(.81*k,2.94-.47*d,2.36-.56*d,.35),
                 (.94*k,3.73-.96*d,2.5-.86*d,.69),
                 (1.02*k,4.66-1.31*d,1.42-.62*d,.76),
                 (1.05*k,4.76-1.41*d,-.33,.78),
                 (.99*k,4.14-1.23*d,-2.17+.31*d,.71),
                 (.78*k,2.84-.85*d,-3.35+.6*d,.48),
                 (.61*k,1.5,-3.65+.47*d,.08)],8))
    return merge(*parts)


def nape(length):
    locks=[]
    for k in range(-3,4):
        d=abs(k)/3
        length0=length+.22*cos(k*4)
        locks.append(lock([(.74*k,2.16,-2.83+.7*d,.69),(.81*k,.41,-3.25+.84*d,.83),
                           (.83*k,-1.11,-3.23+.96*d,.72),
                           (.88*k,-length0+1.23*d,-3.23+.95*d,.49),
                           (1.07*k,-length0-.39+1.23*d,-4.35+1.12*d,.065)],6))
    for s in (-1,1):
        locks.append(swept([(2.12,1.56,-2.19,.84),(2.51,.12,-2.36,.91),
                            (2.79,-1.09,-2.39,.82),(3.26,-1.54,-3.57,.06)],s,6,(1,0,0)))
    return locks


def textured(spikes):
    parts=[] if spikes else nape(3.41)
    # Three broken rows of asymmetric clumps. A low fringe falls forward on
    # the mullet while the pointed tips splay out from the short spiked cut.
    for j,(count,r,y) in enumerate([(12,2.73,3.17),(8,1.67,4.03),(4,.68,4.25)]):
        for i in range(count):
            a=TAU*(i+.41*j+.08)/count
            x,z=sin(a),cos(a)
            def p(d,h,turn,w):
                return (x*d+z*turn,h,z*d-x*turn-.27,w)
            h=y+.16*sin(5*a+j)
            if spikes:
                path=[p(r*.75,h-.94,0,.7),p(r,h,.15,.94-j*.1),
                      p(r+1.33-.28*j,h+.58+j*.48+.38*sin(a*3+j),.68,.06)]
            else:
                path=[p(r*.76,h-.3,.64,.72),p(r,h+.36,0,.87-.075*j),
                      p(r+.48,h+.14,-.36,.63),p(r+.84,h-.89+.23*j,-.88,.06)]
            parts.append(lock(path,5,(z,0,-x)))
    return merge(*parts)


def cloud(puff):
    # One scalloped surface. Stagger successive curl centres to keep the
    # contour continuous from above and avoid piles of overlapping spheres.
    if not puff:
        rows=[(-2.76,1.36,1.5,-2.48),(-2.26,2.46,2.21,-2.11),
              (-1.49,3.47,2.85,-1.8),(-.78,4.08,3.35,-1.61),
              (-.04,4.53,3.74,-1.4),(.64,4.73,4.02,-1.29),
              (1.36,4.87,4.24,-1.2),(2.08,4.86,4.33,-1.13),
              (2.71,4.75,4.36,-1.05),(3.24,4.58,4.21,-1.02),
              (3.84,4.23,3.98,-1.02),(4.46,3.87,3.68,-1.01),
              (5.08,3.33,3.23,-1.01),(5.55,2.79,2.64,-1),
              (5.93,2.05,1.94,-1),(6.2,1.33,1.23,-1),(6.31,.55,.52,-1)]
        def raise_front(t,i):
            # The lower part wraps behind the ears. Offset along the normal
            # so the scallops keep their roundness around the hairline.
            lift=[2.8,3.22,3.74,3.69,3.18,2.71,2.11,1.65,1.27,.89,.54,.31,.16,0,0,0,0]
            return lift[i]*max(0,sin(t))**1.88
        v,f=loft_y(rows,40,lambda t,i:'hair',(True,True),yfn=raise_front)['hair']
        seeds=[]
        for k in range(110):
            y=1-2*(k+.5)/110
            r=sqrt(1-y*y)
            seeds.append((r*cos(k*2.40),y,r*sin(k*2.40)))
        pts=[]
        for x,y,z in v:
            u,w,q=x,y-1.56,z+1.04
            length=sqrt(u*u+w*w+q*q)
            dist=max((a*u+b*w+c*q)/length for a,b,c in seeds)
            swell=.42*max(0,1-(1-dist)*39)**.68
            pts.append((x+u*swell/length,y+w*swell/length,z+q*swell/length))
        return {'hair':(pts,f)}
    rows=[]
    for j in range(19):
        a=pi*(j+.42)/18.84
        r=sin(a)
        rows.append((-cos(a),r,r,0))
    def wobble(t,j):
        return 1+(.052+.012*sin(5*t+j))*(cos(10*t+1.5*j)+.44*cos(5*t-2*j))+.025*sin(7*t-j)
    v,f=loft_y(rows,36,lambda t,i:'hair',(True,True),rfn=wobble)['hair']
    pts=[]
    for i,(x,y,z) in enumerate(v):
        ripple=.11*sin(.87*i)*sqrt(max(0,1-y*y))
        pts.append((x*3.86,3.52+y*3.58+ripple,-3.06+3.35*z))
    smooth=rings([(2.75,3.18,3.21,-.45),(3.6,2.93,2.86,-.25),
                  (4.2,2.34,2.38,-.4),(4.65,1.26,1.2,-.86)],20,
                 rfn=lambda t,i:1+.017*cos(10*t))
    return merge(smooth,{'hair':(pts,f)})


def sponge():
    parts=[]
    for j,(n,r,h) in enumerate([(16,2.92,3.27),(12,2.18,3.72),(8,1.34,4.21),(4,.51,4.50)]):
        for i in range(n):
            a=TAU*(i+.48*j)/n
            x,z=sin(a),cos(a)
            y=h+.14*sin(3*a+j)
            def p(rad,dy,w):
                return (x*rad,y+dy,z*rad-.25,w)
            parts.append(lock([p(.87*r,-.65,.59),p(r+.14,.12,.61),p(r+.34,.59,.44),
                               p(r+.38,.73,.18)],5,(z,0,-x)))
    return merge(*parts)


def plaits(bob):
    parts=[rings([(2.76,3.13,3.05,-.33),(3.56,2.9,2.95,-.34),
                   (4.17,2.12,2.16,-.24),(4.39,1,1.11,-.20)])]
    # Parted arches with shorter loose, alternating twists or longer blunt
    # braids that turn down at the cheek. Staggered rings suggest the weave.
    for s in (-1,1):
        for i in range(6):
            z=2.64-i*1.11
            end=-3.53+.27*cos(3*i) if bob else .64+.74*sin(i*3.82+s*.44)-.51*i
            top=4.54-.135*(i-2.3)**2
            reach=3.96-.195*(i-2.7)**2
            if not bob:
                reach+=.29+.23*sin(i*4+s)
            r=.455 if bob else .565
            path=[(.24,top-.56,z*.96,r*.55),(.96,top+.27,z+.17,r),
                  (1.8,top+.12,z+.20,r*1.09),(min(2.7,reach-.47),top-.52,z+.11,r),
                  (reach-.28,2.37,z+.06,r)]
            for j in range(1,7 if bob else 6):
                t=j/(6 if bob else 5)
                x=reach+(.16*sin(t*3) if bob else .41*sin(t*3+i)+.13*cos(j*1.7))
                zz=z-.19*t+(.025 if bob else .15)*sin(j*1.7+i)
                path.append((x,2.37+(end-2.37)*t,zz,r*((.70 if bob else .75) if j%2 else 1.08)))
            parts.append(swept(path,s,5,axis=(0,0,1)))
        for i in range(2):
            x=.46+i*1.07
            parts.append(swept([(x,3.71,-1.9,.48),(x,3.02,-3.1,.6),(x,1.48,-3.55,.54),
                               (x,-.19,-3.84,.47),(x,-1.91 if not bob else -3.04,-3.68,.40)],s,5,(1,0,0)))
    return merge(*parts)


def tied():
    parts=[]
    for k in range(-3,4):
        d=abs(k)/3
        parts.append(lock([(.85*k,2.75-.25*d,2.39-.68*d,.33),
                    (1.00*k,3.8-.94*d,2.39-.72*d,.60),
                    (1.07*k,4.61-1.65*d*d,.69,.64),
                    (1.12*k,4.61-1.93*d*d,-1.03,.64),
                    (.97*k,3.57-2.18*d,-2.73+.46*d,.59),
                    (.58*k,1.68-1.31*d,-3.67,.56),
                    (.23*k,.01,-4.06,.4)],7))
    for s in (-1,1):
        parts.append(swept([(2.77,1.77,1.64,.36),(3.23,1.37,.19,.52),(3.18,1.08,-1.85,.55),
                            (2.35,.54,-3.14,.56),(.6,.07,-4.14,.37)],s,6,(0,1,0)))
    for i in range(8):
        a=TAU*i/8
        x,z=sin(a),cos(a)
        parts.append(lock([(.54*x,.11,-3.89+.28*z,.44),(.91*x,-.55,-4.81+.5*z,.55),
                          (1.35*x,-1.71,-5.30+z,.57),(1.84*x,-3.33,-5.65+z,.54),
                          (1.95*x,-4.76+.68*z+.4*sin(3*a),-5.89+z,.42)],6))
    return merge(*parts)


def collection():
    return dict(waves=waves(),curtains=parted(),brushback=brushback(),modernMullet=textured(False),
                texturedSpikes=textured(True),layeredShag=parted(True),roundedAfro=cloud(False),
                highPuff=cloud(True),spongeTwists=sponge(),twoStrandTwists=plaits(False),
                boxBraidBob=plaits(True),tiedBackLocs=tied())


def save_scene(styles,path):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    face=bpy.data.meshes.new('D • shared head')
    v,f=clean(head())['skin']
    face.from_pydata(list(map(to_bl,v)),[],f)
    for i,(key,style) in enumerate(styles.items()):
        col=bpy.data.collections.new('%02d %s'%(i+1,key))
        bpy.context.scene.collection.children.link(col)
        obj=bpy.data.objects.new(key+'.head',face)
        col.objects.link(obj)
        obj.location=(12*(i%4),14*(i//4),0)
        hair=bpy.data.meshes.new(key)
        v,f=merge(style,taper())['hair']
        hair.from_pydata(list(map(to_bl,v)),[],f)
        cap=bpy.data.objects.new(key,hair)
        col.objects.link(cap)
        cap.location=obj.location
        cap.scale=HAIR_SCALE[0],HAIR_SCALE[2],HAIR_SCALE[1]
    bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()),compress=True)


if __name__=='__main__':
    styles=collection()
    if '--' in sys.argv:
        save_scene(styles,Path(sys.argv[sys.argv.index('--')+1]))
    else:
        data={k:enc(clean(m))['hair'] for k,m in styles.items()}
        out=ROOT/'src/render/hair-collection-data.js'
        out.write_text("// Generated by tools/art/hair_collection.py\nWGN.hairCollection="+json.dumps(data,separators=(',',':'))+";\n")
        print(out.stat().st_size,{k:tris(m) for k,m in styles.items()})
