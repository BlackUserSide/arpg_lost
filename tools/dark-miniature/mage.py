"""Moonweaver. Blender 5.3, +Z up, facing -Y."""
import sys
from math import sin, cos, pi, tau
from pathlib import Path

import bpy as b
from mathutils import Vector as V

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from miniature import (root, group, material, iron, brass, gold, bronze, hide,
                       mesh, ball, loft, oval, plate, cord, polygon, ring, render)

root.name = 'Moonweaver'
amethyst = material('Royal violet', (.064,.016,.143), .06,.57)
velvet = material('Dusk velvet', (.031,.009,.075), .03,.62)
midnight = material('Midnight', (.015,.014,.041), .04,.55)
silk = material('Blue silk', (.009,.073,.107), .16,.43)
peacock = material('Peacock', (.012,.182,.207), .22,.42)
leather = material('Aubergine leather', (.073,.022,.037), .2,.46)
shadow = material('Velvet shadow', (.001,.001,.004), 0,1)
wood = material('Yew', (.12,.043,.021), .19,.39)
opal = material('Opal', (.015,.43,.51), .48,.2)
ice = material('Starlight', (.082,.82,1), glow=4)
aether = material('Aether', (.004,.245,.69), glow=2.15)
lapis = material('Lapis', (.005,.082,.275), .52,.21)
paper = material('Vellum', (.52,.335,.173),0,.61)


def smooth(o):
    for f in o.data.polygons:
        f.use_smooth = True
    return o


def glow(name, location, energy, owner):
    lamp = b.data.lights.new(name, 'POINT')
    lamp.energy = energy
    lamp.color = (.024,.44,1)
    lamp.shadow_soft_size = .12
    obj = b.data.objects.new(name,lamp)
    b.context.scene.collection.objects.link(obj)
    obj.parent = owner
    obj.location = location


def star(x,y,z,r,m=gold):
    polygon('Compass rose', [(x+sin(i*pi/4)*r*(.76 if i%2==0 else .21),
                              z+cos(i*pi/4)*r*(1 if i%2==0 else .21))
                             for i in range(8)],y,.024,m,.003)


def gem(pos, r, h, lit=False):
    x,y,z = pos
    rings = [oval(z+h*dz,x,y,r*k,r*k*.79,6) for dz,k in [(-1,.014),(-.31,.97),(.27,1),(1,.014)]]
    jewel = loft('Star cut', rings, aether if lit else lapis, .004)
    jewel.data.materials.append(ice if lit else opal)
    jewel.data.materials.append(opal if lit else peacock)
    for face in jewel.data.polygons:
        face.material_index = [2,0,0,0,2,0,0,1,0,2,0,2,1,0,2,0,0,2][face.index%18]


def clasp(x,y,z,r):
    ball('Setting',(x,y,z),(r,.056,1.14*r),brass)
    ring(x,y-.052,z,.82*r,.018,gold)
    gem((x,y-.063,z),r*.62,r*.89)


def arc(start,end,n):
    return [start+(end-start)*i/n for i in range(n+1)]


# Boots, a weighted underskirt, and an open overcoat with gold piping
for s in (-1,1):
    group('Boot',(.382*s,.11*s,0),(0,0,18*s))
    plate('Heel',[(.014,0,-.14,.255,.394),(.113,0,-.14,.271,.416)],midnight,power=.73)
    plate('Boot',[(.106,0,-.14,.267,.418),(.225,0,-.14,.258,.404),(.34,0,0,.216,.283),(.69,0,0,.237,.249)],hide,power=.79)
    cord(oval(.126,0,-.14,.266,.417,power=.74),.019,brass,loop=True)
    plate('Spat',[(.289,0,-.06,.249,.353),(.362,0,-.018,.242,.31)],leather)
    star(0,-.407,.288,.069)
    plate('Cuff',[(.398,0,0,.26,.286),(.58,0,0,.29,.28)],iron,dip=.047)
    cord(oval(.42,0,0,.266,.29,dip=.062),.031,brass,loop=True)


def skirt(a,t,extra=0):
    flare = t**1.3
    radius = .514+.52*flare+.091*flare*cos(11*a+.52*t)+extra
    return (radius*sin(a), .155*flare-radius*.813*cos(a),
            1.667-1.31*t+flare*(.126*cos(a)+.033*sin(7*a)))


def cloth(name,grid,mat,thickness=.032):
    n = len(grid[0])
    faces = [(j,j+1,j+n+1,j+n) for i in range(len(grid)-1) for j in range(n*i,n*i+n-1)]
    obj = smooth(mesh(name,sum(grid,[]),faces,mat))
    shell = obj.modifiers.new('Lining','SOLIDIFY')
    shell.thickness=thickness
    shell.offset=0
    return obj


group('Mantle')
plate('Underdress',[(.429,0,0,.676,.515),(.73,0,0,.687,.536),(1.694,0,0,.504,.402)],midnight,n=36)
ts = arc(0,1,22)
angles = arc(0,tau,112)
def coat(a,t,extra=0):
    opening = .158+.473*t
    return skirt(opening+a*(1-opening/pi),t,extra)


cloth('Travelling coat',[[coat(a,t) for a in angles] for t in ts],velvet)
for t,r,m in [(1,.026,brass),(.914,.012,gold)]:
    cord([coat(a,t,.024) for a in angles],r,m)
for a in (0,tau):
    cord([coat(a,t) for t in ts],.026,gold)
for i in range(1,24):
    a=i*tau/24
    cord([coat(a+da,t,.025) for da,t in [(-.062,.96),(0,.866),(.062,.96)]],.009,brass)

# A compass embroidered directly on the curved back, following the folds.
def embroider(points, radius=.011, mat=gold):
    cord([skirt(pi-u,t,.03) for u,t in points],radius,mat,'Goldwork')


for rad in (.302,.355):
    embroider([(rad*cos(a),.438+rad*.544*sin(a)) for a in arc(0,tau,68)])
for sign in (-1,1):
    embroider([(sign*.075,.06),(sign*.103,.211),(sign*.494,.43),
               (sign*.095,.661),(0,.852)],.017,brass)
    embroider([(sign*.34,.018),(sign*.383,.139),(sign*.648,.424),
               (sign*.45,.588),(sign*.322,.748),(sign*.314,.881)],.011)
    for j in range(4):
        a=.095+j*.175
        t=.19+j*.022
        embroider([(sign*a,t-.024),(sign*(a-.036),t),(sign*a,t+.024),
                   (sign*(a+.036),t),(sign*a,t-.024)],.01,brass)
embroider([(.163*sin(i*pi/4)*(.31 if i%2 else 1),
            .438+.151*cos(i*pi/4)*(.29 if i%2 else 1)) for i in range(9)],.018)
for i in (1,2,3,6,7,8):
    a=i*tau/9
    embroider([(a-pi,t) for t in arc(.05,.845,16)],.008,brass)


def stole(u,t):
    return (.265*u*(1+.21*t),-.472-.224*t+.036*cos(2*pi*u),1.62-1.275*t+.212*t**3*abs(u))


cloth('Stole',[[stole(u,t) for u in arc(-1,1,28)] for t in ts],silk)
for u in (-1,1):
    cord([stole(u,t) for t in ts],.019,gold)
cord([stole(u,1) for u in arc(-1,1,28)],.024,brass)
for z,r in [(.657,.123),(.938,.058),(1.117,.033)]:
    star(0,-.49-.17*(1.62-z),z,r)

plate('Bodice',[(1.48,0,0,.474,.377),(1.75,0,0,.488,.392),(2.15,0,0,.689,.434),(2.38,0,0,.488,.42)],amethyst)
plate('Girdle',[(1.421,0,0,.61,.524),(1.67,0,0,.565,.477)],hide)
for z,w,d in [(1.43,.606,.525),(1.668,.565,.477)]:
    cord(oval(z,0,0,w,d),.024,brass,loop=True)
for a in [-.94,-.59,.59,.94]:
    ball('Rivet',(.594*sin(a),-.51*cos(a),1.56),(.035,.03,.035),gold)
clasp(0,-.535,1.55,.152)
for s in [-1,1]:
    cord([(s*.057,-.412,1.681),(s*.249,-.392,1.925),(s*.452,-.36,2.14)],.025,brass)
for z in (1.758,1.852):
    ball('Button',(0,-.427,z),(.033,.033,.033),gold)

# A brass-bound pocket grimoire and a potion on opposite hips.
group('Grimoire',(.631,-.441,1.212),(9,-12,24))
for y in (.105,-.083):
    polygon('Cover',[(-.228,-.283),(.228,-.283),(.228,.283),(-.228,.283)],y,.045,leather,.018)
polygon('Pages',[(-.217,-.257),(.208,-.257),(.208,.257),(-.217,.257)],.064,.15,paper)
plate('Spine',[(-.278,-.207,0,.049,.128),(.278,-.207,0,.049,.128)],hide)
for i in [-1,1]:
    cord([(-.23,-.131,i*.23),(.22,-.131,i*.23),(.22,.098,i*.23)],.025,brass)
    cord([(i*.14,0,.27),(i*.12,.168,.421)],.026,hide)
ring(0,-.136,0,.132,.013,gold)
star(0,-.142,0,.156)

group('Elixir',(-.583,-.438,1.227),(0,14,-23))
ball('Flask',(0,0,0),(.141,.148,.17),opal)
for z,r,m in [(.113,.09,brass),(.189,.074,wood),(.225,.103,gold)]:
    plate('Finial',[(z,0,0,r,r),(z+.061,0,0,r,r)],m)
cord(oval(-.039,0,0,.143,.148),.016,gold,loop=True)

# Gathered sleeves and gilt cuffs. Local -Z follows the arm.
def segment(name, a, b):
    obj=group(name,a)
    v=V(b)-V(a)
    obj.rotation_euler=v.to_track_quat('-Z','Y').to_euler()
    return v.length


for s in (-1,1):
    shoulder=(s*.58,0,2.14)
    elbow=(s*(1.037 if s<0 else .94),-.114,1.696)
    wrist=(s*(1.415 if s<0 else 1.182),-.598,1.787 if s<0 else 1.967)
    segment('Upper sleeve',shoulder,elbow)
    ball('Gathered silk',(0,0,-.315),(.323,.33,.47),velvet)
    for j in range(2):
        z=-.285+j*.157
        plate('Epaulette',[(z,0,0,.385,.391),(z+.12,0,0,.366,.371),(z+.264,0,0,.221,.232)],iron,dip=.04)
        cord(oval(z,0,0,.39,.39,dip=.04),.027,brass,loop=True)
    length=segment('Bell sleeve',elbow,wrist)
    plate('Velvet', [(-length-.022,0,0,.325,.325),(-length+.118,0,0,.31,.31),(-.233,0,0,.241,.246),(0,0,0,.256,.256)],amethyst)
    plate('Facing',[(-length-.046,0,0,.338,.34),(-length+.119,0,0,.326,.325)],midnight)
    for z,r in [(-length-.046,.34),(-length+.119,.323)]:
        cord(oval(z,0,0,r,r),.022,gold,loop=True)
    for j in range(0,12):
        a=j*pi/6
        ball('Stud',(.335*sin(a),.335*cos(a),-length+.035),(.025,.025,.044),brass)
    plate('Bracer',[(-length-.15,0,0,.165,.169),(-length-.04,0,0,.206,.2)],hide)
    cord(oval(-length-.144,0,0,.168,.169),.024,brass,loop=True)

# The hood and collar frame two glowing eyes
group('Cowl')
for i,m in enumerate([midnight, silk, peacock]):
    z=2.171+.126*i
    w=.808-.046*i
    plate('Cowl',[(z,0,0,w,.576),(z+.103,0,0,w+.014,.596),(z+.183,0,0,w-.06,.526)],m,.029,dip=.31-.064*i)
    cord(oval(z+.031,0,0,w,.586,dip=.31-.064*i),.014,brass if i==0 else silk,loop=True)
clasp(0,-.598,2.01,.151)
for s in (-1,1):
    cord([(s*(.102+.516*t),-.602+.24*t*t,2.011-.129*sin(t*pi)+.259*t)
          for t in arc(0,1,18)],.017,gold)
ball('Hood',(0,.037,2.942),(.679,.612,.722),midnight)
ball('Hidden face',(0,-.293,2.945),(.558,.419,.523),shadow)
for s in [-1,1]:
    cord([(s*.486,-.42,2.491,.47),(s*.565,-.473,2.76),(s*.551,-.475,3.098),(s*.448,-.373,3.402)],.103,velvet)
    cord([(s*.45,-.449,2.48,.075),(s*.476,-.545,2.701),
          (s*.468,-.547,3.103),(s*.399,-.476,3.34)],.02,brass)
    ball('Eyes',(s*.23,-.673,2.944),(.049,.041,.123),ice,14*s)
    ball('Eyes',(s*.23,-.656,2.944),(.071,.042,.136),aether,14*s)


# Wavy, upturned brim, slouching point and a sextant brooch
group('Astronomer hat',(0,.016,3.35),(0,-4,0))
def brim(a,t):
    radius=.556+t*(.614+.037*cos(3*a+.75))
    h=t*(.092*sin(3*a+.5)+.048*cos(2*a)-.059*cos(a))+.077*t**4
    return (radius*sin(a),-.855*radius*cos(a),h-.123*sin(t*pi))


angles=arc(0,tau,96)
cloth('Brim',[[brim(a,t) for a in angles] for t in arc(0,1,18)],amethyst,.089)
cord([brim(a,1) for a in angles],.052,brass,loop=True)
cord([(x,y,z+.047) for x,y,z in [brim(a,.919) for a in angles]],.014,gold,loop=True)
cord([(x,y,z-.049) for x,y,z in [brim(a,.913) for a in angles]],.013,gold,loop=True)
# Each elliptical cross-section turns with the hooked tip.
hat_profile=[
    (-.061,0,0,.756,0),(.094,-.009,0,.702,-.12),(.228,-.047,0,.665,-.11),
    (.326,-.065,0,.603,-.14),(.36,-.054,0,.626,-.12),(.438,-.029,0,.589,-.10),
    (.513,-.076,0,.505,-.12),(.661,-.092,.052,.432,.08),
    (.765,-.073,.078,.378,.213),(.801,-.077,.08,.39,.28),(.933,.051,.12,.304,.579),
    (1.029,.227,.136,.236,1.03),(1.055,.46,.123,.178,1.59),
    (.996,.678,.089,.118,1.96),(.864,.823,.08,.071,2.47),(.726,.856,.066,.009,2.82)]
rings=[]
for z,x,y,w,tilt in hat_profile:
    rings.append([(x+w*sin(a)*cos(tilt),y-w*.88*cos(a),z-w*sin(a)*sin(tilt)) for a in angles[:-1:3]])
smooth(loft('Felt',rings,amethyst,0))
plate('Hat band',[(.003,0,0,.777,.688),(.232,-.046,0,.684,.61)],leather,.018,n=48)
for z,x,w in [(.012,0,.78),(.226,-.046,.689)]:
    cord(oval(z,x,0,w,w*.889,n=48),.021,gold,loop=True)
for a in arc(-pi,pi,24)[:-1]:
    if abs(a)>.36:
        ball('Stud',(-.024+.743*sin(a),-.658*cos(a),.128),(.03,.03,.029),brass)
for i in (5,8,10):
    cord(rings[i],.012,brass,loop=True)
ring(-.045,-.711,.221,.164,.027,gold)
star(-.045,-.727,.218,.24)
gem((-.045,-.76,.218),.072,.121)
for i in (6,7,9):
    for j in (0,4,8,12,16,20,24,28):
        x,y,z=rings[i][j]
        ball('Golden pin',(x,y,z),(.023,.023,.023),gold)
cord([(.855,.063,.764),(.858,.062,.544)],.012,gold)
ball('Bell',(.856,.065,.75),(.062,.06,.068),gold)
star(.856,.055,.472,.112)
ball('Drop',(.856,.05,.348),(.025,.025,.049),opal)

# Fingerless gloves and a small hovering constellation
group('Staff hand',(-1.456,-.782,1.806))
ball('Glove',(0,0,0),(.205,.16,.188),hide)
for i in range(4):
    ball('Knuckle',(-.026,-.151,.126-i*.081),(.146,.089,.054),leather)
ball('Thumb',(.116,-.133,.081),(.081,.104,.136),hide,24)
group('Spell hand',(1.26,-.782,2.048),(0,-8,12))
ball('Palm',(0,0,0),(.216,.196,.099),hide)
for i in range(4):
    x=(i-1.5)*.097
    tip=(x*1.45,-.214+.055*abs(i-1.5),.136+.032*cos(i))
    cord([(x,-.046,0),(x*1.34,-.173,.039),tip],.051,leather)
    ball('Finger',tip,(.051,.051,.062),leather)
ball('Thumb',(-.167,.019,.079),(.077,.096,.143),hide,-32)

spell=group('Astral flame',(1.31,-.834,2.575))
gem((0,0,0),.129,.258,True)
for i in range(2):
    pts=[]
    for a in arc(0,1,56):
        t=5.2*a+pi*i
        r=.251*(1-.44*a)
        pts.append((r*cos(t),r*sin(t),.51*a-.237,.08+sin(pi*a)**.73))
    cord(pts,.011,aether)
    ball('Spark',pts[31][:3],(.024,.024,.024),ice)
for i in range(7):
    a=i*2.41
    r=.27+.098*sin(5*a)
    star(r*sin(a),.087*cos(2*a),r*cos(a),.023+.013*cos(a),ice)
glow('Spell light',(0,-.081,-.174),12,spell)

# An inclined polished yew staff with a twin crescent enclosing a cut crystal
staff=group('Lunar staff',(-1.49,-.864,1.806),(0,-15,-7))
plate('Yew',[(-1.86,0,0,.05,.05),(-1.53,0,0,.069,.069),
             (-.68,0,0,.067,.067),(.614,0,0,.085,.085),(1.19,0,0,.116,.116)],wood,n=12)
plate('Grip',[(-.47,0,0,.088,.088),(.481,0,0,.093,.093)],hide)
for z,r,h in [(-1.856,.079,.201),(-1.63,.081,.058),(-.493,.109,.068),(.412,.111,.072),
              (.651,.111,.045),(.854,.134,.052),(.928,.131,.042),(1.07,.155,.125)]:
    plate('Ferrule',[(z,0,0,r*.89,r*.89),(z+h,0,0,r,r)],brass)
    cord(oval(z+h,0,0,r,r),.013,gold,loop=True)
for offset in [0,pi]:
    for z0,z1,w in [(-1.573,-.486,.069),(.5,.876,.093)]:
        cord([((w+.009*t)*sin(3*pi*t+offset),(w+.009*t)*cos(3*pi*t+offset),z0+t*(z1-z0)) for t in arc(0,1,52)],.012,gold)
def crescent():
    shape=[]
    for a in arc(-2.345,2.345,48):
        x=.455*sin(a)
        z=1.686-.455*cos(a)
        w=.093*(1-abs(a/2.355)**1.54)+.003
        shape.append([(x+sin(a)*w*cos(t),.087*sin(t),z-cos(a)*w*cos(t)) for t in arc(0,tau,10)[:-1]])
    smooth(loft('Lunar cradle',shape,brass,0))
    cord([(row[0][0],-.02,row[0][2]) for row in shape],.012,gold)


crescent()
ring(0,0,1.69,.323,.011,gold)
gem((0,0,1.749),.174,.329,True)
for s in (-1,1):
    ball('Moonstone',(s*.45,-.081,1.676),(.04,.028,.045),opal)
clasp(0,-.135,1.188,.139)
star(0,0,2.199,.084,ice)
glow('Crystal light',(0,-.18,1.68),9,staff)

render('Moonweaver.blend',4.5,62,offset=.304,center=2.246,scale=5.24)
