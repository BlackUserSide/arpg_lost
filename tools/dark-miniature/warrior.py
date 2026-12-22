# Blender 5.3. Run in background with --python-exit-code 1 -P warrior.py -- OUTPUT [draft|final|sprites]
"""The Eclipse Guard. Dimensions in model units. Front is -Y, Z up."""
import bpy as b
import sys
from math import sin, cos, pi, radians, copysign, tau
from mathutils import Vector as V
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from miniature import (root, group, material, iron, blue, black, brass, gold, bronze, hide,
                       mesh, ball, loft, oval, plate, cord, polygon, ring, render)
root.name = 'Eclipse Guard'

red = material('Madder velvet',(.198,.006,.012),0,.62)
wine = material('Ox blood',(.081,.002,.007),0,.66)
fire = material('Vermilion',(.447,.021,.02),0,.52)
silver = material('Sword edge',(.56,.65,.71),.84,.21)
blade = material('Folded steel',(.136,.196,.22),.73,.37)
ember = material('Amber fire',(1,.115,.002),glow=7)
light = material('Hot core',(1,.42,.07),glow=10)

def sun(x,y,z,r):
    for i in range(16):
        a=i*tau/16
        def at(t,m):
            return x+r*m*sin(t),z+r*m*cos(t)
        polygon('Sun ray',[at(a-.19,.5),at(a,.99 if i%2==0 else .75),at(a+.19,.5)],y,.036,gold,.005)
    ball('Obsidian',(x,y-.032,z),(r*.5,.055,r*.5),black)
    ring(x,y-.067,z,r*.50,.044*r,gold)
    ring(x,y-.054,z,r*.548,.016*r,brass)


# Split greaves, knee cops and articulated sabatons
for side in [-1,1]:
    group('Left leg' if side==1 else 'Right leg',(.52*side,.12*side,0),(0,0,side*18))
    plate('Thigh',[(.67,.04*side,0,.25,.24),(1.52,-.19*side,0,.33,.33)],hide)
    plate('Sole',[(.015,0,-.12,.33,.51),(.13,0,-.12,.35,.52)],black,power=.64)
    plate('Toe',[(.115,0,-.13,.35,.52),(.24,0,-.14,.35,.51),(.34,0,-.06,.29,.4),(.46,0,0,.255,.29)],iron,power=.64)
    plate('Toe rim',[(.12,0,-.14,.36,.52),(.18,0,-.14,.36,.52)],brass,power=.64)
    for i in range(3):
        plate('Instep',[(.27+i*.074,0,-.21+i*.072,.32-i*.014,.36),(.34+i*.074,0,-.14+i*.072,.315-i*.014,.34)],blue if i==0 else iron,power=.73)
    plate('Greave',[(.39,0,0,.31,.32),(.61,0,0,.265,.285),(.89,-.04*side,0,.334,.34)],iron,n=12)
    plate('Cuff',[(.38,0,0,.326,.34),(.47,0,0,.313,.326)],brass)
    cord([(0,-.34,.42),(0,-.298,.61),(-.04*side,-.35,.89)],.024,gold)
    ball('Knee',(-.065*side,-.16,.93),(.36,.285,.33),iron)
    for m,k,y in [(brass,1,-.377),(blue,.83,-.407)]:
        polygon('Knee shield',[(x*k-.065*side,.93+z*k) for x,z in [(0,-.33),(.27,-.08),(.3,.14),(0,.29),(-.3,.14),(-.27,-.08)]],y,.055,m,.022)
    polygon('Knee spike',[(x-.065*side,.93+z) for x,z in [(0,-.2),(.071,.02),(0,.17),(-.071,.02)]],-.463,.025,gold)

# Cloth panel with sculpted folds, contrasting selvedge and a ragged lower edge.
def drape(name, start, end, widths, pleat, mat, rag):
    rows=[]
    for j in range(17):
        t=j/16
        row=[]
        for i in range(49):
            u=i/24-1
            x=(widths[0]*(1-t)+widths[1]*t)*u + (.19 if rag else -.055)*t*t
            y=start[0]*(1-t)+end[0]*t + pleat*(.6+.4*t)*(.78*cos(4*pi*u+t)+.25*sin(8*pi*u)-1.85*u*u)
            if rag:
                y=cape_y(x,start[1]*(1-t)+end[1]*t)
            z=start[1]*(1-t)+end[1]*t+t**6*(.16*abs(u)+(.12*abs(sin(12*u))+.18*(i in (6,32,43)) if rag else .03*sin(u*5)))
            row.append((x,y,z))
        rows.append(row)
    faces=[(i,i+1,i+50,i+49) for j in range(16) for i in range(j*49,j*49+48)]
    ob=mesh(name,sum(rows,[]),faces,mat)
    ob.modifiers.new('Cloth lining','SOLIDIFY').thickness=.033
    for i in (2,46):
        cord([row[i] for row in rows],.015,brass)
    cord(rows[15],.016,brass)


def cape_y(x,z):
    t=(2.58-z)/2.39
    u=(x-.19*t*t)/(.49+.66*t)
    return .53+.51*t+.116*(.2+.8*t)*(.78*cos(4*pi*u+t)+.25*sin(8*pi*u))-u*u*(.093+.12*t)


def stitch(points, r, mat):
    cord([(x,cape_y(x,z)+.043,z) for x,z in points],r,mat,'Embroidery')


group('Mantle')
drape('Cape',(.53,2.58),(1.04,.19),(.49,1.15),.116,red,True)
for radius in (.252,.297):
    stitch([(.044+radius*cos(a*pi/32),1.565+radius*sin(a*pi/32)) for a in range(65)],.012,brass)
for i in range(16):
    angle=i*pi/8
    length=(.64 if i%4==0 else .525) if i%2==0 else .407
    stitch([(.044+sin(angle+a)*r,1.565+cos(angle+a)*r) for a,r in [(-.136,.31),(-.077,(length+.31)/2),(0,length),(.077,(length+.31)/2),(.136,.31)]],.013,brass)
group('Breastplate')
plate('Gambeson',[(1.06,0,0,.64,.415),(1.71,0,0,.55,.41),(2.42,0,0,.76,.46)],black)
for i in range(3):
    z=1.03+i*.174
    w=.86-i*.077
    plate('Tassets',[(z,0,0,w,.518),(z+.21,0,0,w-.07,.47)],iron,power=.8)
    plate('Tasset trim',[(z,0,0,w+.007,.531),(z+.04,0,0,w+.003,.522)],brass,power=.8)
drape('Tabard',(-.54,1.57),(-.59,.52),(.26,.34),.039,red,False)
for i in range(2):
    plate('Fauld',[(1.65+.155*i,0,0,.61,.445),(1.87+.155*i,0,0,.705,.486)],blue if i==0 else iron,dip=.045)
plate('Cuirass',[(1.98,0,0,.63,.47),(2.23,0,0,.825,.56),(2.5,0,.02,.78,.49),(2.65,0,.03,.49,.4)],iron,dip=.106)
cord(oval(1.98,0,0,.638,.48,dip=.106),.037,brass,loop=True)
for s in [-1,1]:
    cord([(0,-.48,1.88),(.24*s,-.534,2.1),(.59*s,-.415,2.31)],.026,gold)
plate('Belt',[(1.49,0,0,.71,.555),(1.69,0,0,.694,.54)],hide,power=.75)
for z in (1.49,1.69):
    cord(oval(z,0,0,.701,.55,power=.75),.018,bronze,loop=True)
for i in [-2,-1,1,2]:
    ball('Stud',(i*.204,-.556+.021*i*i,1.59),(.034,.027,.034),gold)
polygon('Buckle',[(-.18,1.46),(.18,1.46),(.18,1.72),(-.18,1.72)],-.545,.069,brass,.025)
sun(0,-.615,1.59,.133)
# Folded cowl
for i in range(3):
    w=.68-.02*i
    plate('Scarf',[(2.49+i*.11,0,0,w,.55),(2.59+i*.11,0,0,w+.021,.571),(2.68+i*.11,0,0,w-.025,.52)],wine if i==0 else red,.025,dip=.225-.036*i)
ball('Clasp',(-.518,-.447,2.45),(.173,.069,.173),brass)
sun(-.518,-.51,2.45,.153)

for s in [-1,1]:
    group('Shield arm' if s>0 else 'Sword arm',(.901*s,0,2.33),(0,-s*19,0))
    ball('Sleeve',(0,0,-.36),(.298,.305,.57),black)
    for i in range(2):
        z=-.39+.19*i
        plate('Lame',[(z,0,0,.426,.45),(z+.224,0,0,.37,.4)],iron,dip=.035)
        cord(oval(z,0,0,.426,.451,dip=.035),.022,brass,loop=True)
    plate('Pauldron',[(-.07,0,0,.495,.52),(.15,0,0,.483,.51),(.32,0,0,.371,.4),(.417,0,0,.207,.223),(.45,0,0,.05,.05)],blue,.02,dip=.06)
    plate('Gorget trim',[(-.112,0,0,.512,.537),(-.02,0,0,.518,.548)],brass,dip=.06)
    cord(oval(-.025,0,0,.518,.548,dip=.06),.019,gold,loop=True)
    # Raised curling brass scrolls
    for sign in (-1,1):
        path=[]
        for x,z in [(0,-.12),(.09,.017),(.21,.059),(.255,.145),(.22,.21),(.151,.204),(.15,.155)]:
            radius=.505-max(z-.095,0)*.48
            path.append((sign*x,-(radius**2-x*x)**.5-.026,z))
        cord(path,.036,brass)
    ball('Boss',(0,-.54,.071),(.083,.046,.105),gold)
    group('Vambrace',(s*1.073,-.04,1.88),(-34,-s*14,0))
    plate('Bracer',[(-.56,0,0,.25,.26),(-.1,0,0,.325,.33),(.088,0,0,.32,.32)],iron,n=12)
    for z,r in [(-.55,.265),(-.19,.335)]:
        plate('Brass band',[(z,0,0,r,r),(z+.068,0,0,r+.006,r+.006)],brass)
    ball('Elbow cop',(0,.175,.047),(.324,.25,.288),iron)
    ball('Gauntlet',(0,-.046,-.69),(.257,.263,.245),hide)
    for i in range(4):
        x=(i-1.5)*.103
        for j in range(2):
            ball('Finger',(x,-.27+x*x*1.81,-.676-j*.114),(.059,.084,.086),blue if j==0 else iron)
        ball('Knuckle',(x,-.332+x*x*1.81,-.654),(.029,.02,.028),brass)
    ball('Thumb',(-.19*s,-.149,-.6),(.11,.116,.156),iron)

# Longsword: separate planes along the fuller, cutting edge and ridge
group('Dawnblade',(-1.22,-.504,1.38),(-15,43,-14))
plate('Grip',[(-.34,0,0,.083,.086),(.408,0,0,.083,.086)],hide)
ball('Pommel',(0,0,.425),(.133,.119,.146),brass)
guard=[(-.456,-.468),(-.414,-.307),(-.182,-.24),(0,-.192),(.182,-.24),(.414,-.307),(.456,-.468),(.333,-.386),(.156,-.376),(0,-.531),(-.156,-.376),(-.333,-.386)]
polygon('Quillons',guard,.089,.178,brass,.026)
polygon('Guard jewel',[(0,-.507),(.127,-.333),(0,-.187),(-.127,-.333)],-.106,.04,gold)
ball('Garnet',(0,-.145,-.34),(.047,.028,.078),red)
sections=[(-.33,.157),(-.535,.212),(-.65,.179),(-1.42,.154),(-1.82,.002)]
rings=[]
for z,w in sections:
    rings.append([(w*x,w*y,z) for x,y in [(-1,0),(-.73,-.19),(0,-.385),(.73,-.19),(1,0),(.73,.19),(0,.385),(-.73,.19)]])
sword=loft('Blade',rings[::-1],blade,.004)
sword.data.materials.append(silver)
for f in sword.data.polygons:
    f.material_index=int(f.index%8 in (0,3,4,7))
cord([(0,-.084,-.543),(0,-.076,-.652),(0,-.063,-1.24,.01)],.021,iron)

group('Eclipse shield',(1.22,-.716,1.47),(6,-10,12))
outline=[(0,-1.026),(.395,-.592),(.611,-.158),(.71,.682),(.606,.761),(.345,.80),(0,.973),(-.345,.80),(-.606,.761),(-.71,.682),(-.611,-.158),(-.395,-.592)]
for k,y,m,dep in [(1,.12,hide,.2),(.997,-.08,brass,.087),(.911,-.166,bronze,.026),(.872,-.188,iron,.036)]:
    polygon('Heater shield',[(x*k,z*k) for x,z in outline],y,dep,m,.019)
cord([(x*.966,-.165,z*.966) for x,z in outline],.017,gold,loop=True)
for i in [0,1,2,4,6,8,10,11]:
    x,z=outline[i]
    ball('Shield stud',(.946*x,-.182,.946*z),(.031,.022,.031),gold)
sun(0,-.23,.071,.558)


group('Helm',(0,-.052,3.209),(4,0,7))
plate('Armet',[(-.523,0,0,.456,.44),(-.198,0,0,.609,.588),(.225,0,0,.626,.594),(.425,0,0,.516,.485),(.556,0,0,.32,.311),(.6,0,0,.135,.167)],iron,power=.81)
plate('Shadow',[(-.112,0,0,.635,.66),(.182,0,0,.63,.655)],black,power=.81)
for z in (-.106,.172):
    cord(oval(z,0,0,.635,.66,power=.81),.017,brass,loop=True)
for s in [-1,1]:
    for k,m in [(1,brass),(.66,iron),(.36,gold)]:
        ball('Hinge',((.759-.122*k)*s,0,.016),(.098*k+.028,.19*k,.188*k),m)
    platepath=[(0,-.775),(.155,-.735),(.356,-.663),(.518,-.522),(.61,-.333),(.651,-.05)]
    def visor(x,y,z):
        return (x*s,y,z)
    def panel(name, rows, mat, width):
        vs=[v for row in rows for v in row]
        n=len(rows[0])
        fs=[(i,i+1,i+1+n,i+n) for j in range(len(rows)-1) for i in range(j*n,(j+1)*n-1)]
        # Split the warped transition strips to avoid diagonal facets on the visor.
        if name=='Crown':
            strips=[]
            for start,end in zip(rows,rows[1:]):
                for j in range(6):
                    strips.append([V(a).lerp(V(b),j/6) for a,b in zip(start,end)])
            strips.append(rows[-1])
            vs=sum(strips,[])
            fs=[(i,i+1,i+1+n,i+n) for j in range(len(strips)-1) for i in range(j*n,(j+1)*n-1)]
        ob=mesh(name,vs,fs,mat)
        if name=='Crown':
            for face in ob.data.polygons:
                face.use_smooth=True
        ob.modifiers.new('Thickness','SOLIDIFY').thickness=width
        ob.modifiers[-1].offset=0
        bevel=ob.modifiers.new('Clipped edge','BEVEL')
        bevel.width=.012
        bevel.segments=2
    chin=[visor(.81*x,.86*y,-.558+.227*x) for x,y in platepath]
    cheeks=[visor(x,y,-.117+.214*x) for x,y in platepath]
    panel('Faceplate',[chin,cheeks],blue,.058)
    cord(chin,.034,brass)
    cord(cheeks,.024,brass)
    brow=[visor(1.025*x,y-.024,.029+.34*x) for x,y in platepath]
    crest=[visor((.87*x),.85*(y-.024),.59-.23*x) for x,y in platepath]
    crown=[visor(.29*x,.255*(y-.024),.645) for x,y in platepath]
    panel('Crown',[brow,crest,crown],iron,.056)
    cord(brow,.052,brass)
    cord([(x,y-.052,z+.018) for x,y,z in brow],.015,gold)
    cord(crest,.029,gold)
    cord([brow[3],crest[3],crown[3]],.018,brass)
    if s==1:
        cord([brow[0],crest[0],crown[0],(0,0,.656)],.032,brass)
    # Black grille slots along the cheek facets
    for a,c in zip(chin[1:4],cheeks[1:4]):
        u,v=V(a),V(c)
        cord([u.lerp(v,t)+V((.02*s,-.034,0)) for t in (.145,.84)],.037,black,'Breather')
    for radius,mat in [(.030,ember),(.012,light)]:
        cord([(s*x,y-.013,z,k) for x,y,z,k in [(.052,-.73,-.054,.08),(.17,-.71,-.025,.9),(.344,-.642,.019,1),(.51,-.505,.111,.03)]],radius,mat)
cord([(0,-.699,-.55),(0,-.816,-.132),(0,-.821,.026)],.029,gold)
plate('Socket',[(.528,0,0,.209,.19),(.716,0,0,.156,.16),(.782,0,0,.184,.175)],brass)
cord(oval(.761,0,0,.182,.175),.026,gold,loop=True)


def lock(path,mat):
    # Catmull-Rom along the spine, varying radius and swept cross sections
    p=list(map(V,[path[0],*path,path[-1]]))
    centers=[]
    for i in range(1,len(p)-2):
        a,c,d,e=p[i-1:i+3]
        for j in range(5):
            t=j/5
            centers.append(c+((d-a)*t+(2*a-5*c+4*d-e)*t*t+(3*c-a-3*d+e)*t**3)*.5)
    centers.append(p[-1])
    rings=[]
    for i,v in enumerate(centers):
        t=(centers[min(len(centers)-1,i+1)]-centers[max(i-1,0)]).xyz.normalized()
        u=t.cross(V((0,1,0))).normalized()
        w=t.cross(u)
        rings.append([v.xyz+v.w*(u*cos(j*tau/12)+.82*w*sin(j*tau/12)) for j in range(12)])
    ob=loft('Plume',rings,mat,0)
    for p in ob.data.polygons:
        p.use_smooth=True


for i,(shift,wide,m) in enumerate([(-.17,.22,wine),(.02,.285,red),(.17,.159,red),(.282,.075,fire)]):
    lock([(0,0,.712,.094),(-.14,.09,1.007+shift*.38,wide*.72),(-.51,.225,1.124+shift,wide),
          (-.92,.297,.945+shift,wide*.79),(-1.321,.362,.665+shift*.69,wide*.38),
          (-1.636+shift,.37,.765+shift,.002)],m)
for j in range(6):
    h=j*.092
    lock([(-.006,-.068,.736,.045),(-.18,-.04,.905+h*.57,.067),(-.561,.015,.889+h,.075),
          (-.97,.149,.681+h,.066),(-1.36,.258,.505+h,.031),(-1.57+j*.042,.323,.431+h*1.32,.002)], [wine,red,fire,red,red,fire][j])

render('EclipseGuard.blend', 4.57, 64)
