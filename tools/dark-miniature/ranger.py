"""Thorn Warden, a crossbow ranger for the Dark Miniature studies."""
import sys
from pathlib import Path
from math import sin, cos, pi, tau, radians
from mathutils import Vector as V, Euler

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from miniature import (root, group, material, iron, blue, black, brass, gold, bronze,
                       hide, mesh, ball, loft, oval, plate, cord, polygon, ring, render)

root.name = 'Thorn Warden'
pine = material('Black pine', (.006, .032, .025), .03, .78)
moss = material('Juniper', (.016, .076, .068), .03, .64)
night = material('Cloak lining', (.006, .014, .018), .03, .69)
garnet = material('Oxblood', (.147, .009, .016), .08, .55)
ebony = material('Heartwood', (.092, .026, .012), .21, .42)
buff = material('Tooled leather', (.118, .054, .027), .12, .49)
shade = material('Darkness', (.001, .002, .004), 0, .95)
jade = material('Malachite', (.018, .231, .147), .43, .2)
spark = material('Foxfire', (.187, 1, .61), glow=4)
glint = material('Jade haze', (.008, .41, .21), glow=2.5)
edge = material('Keen edge', (.472, .553, .6), .83, .28)
fletch = material('Goshawk', (.47, .335, .19), .09, .63)


def steps(a,b,n):
    return [a+(b-a)*i/n for i in range(n+1)]


def smooth(obj):
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj


def piece(name, rows, mat, thickness=.035):
    n = len(rows[0])
    f = [(i,i+1,i+1+n,i+n) for k in range(len(rows)-1)
         for i in range(k*n,k*n+n-1)]
    obj = smooth(mesh(name,sum(rows,[]),f,mat))
    lining = obj.modifiers.new('Turned hem','SOLIDIFY')
    lining.thickness = thickness
    lining.offset = 0
    return obj


def stud(pos, radius=.031, mat=gold):
    ball('Rivet',pos,(radius,)*3,mat)


def thorn(x,y,z,r):
    # Faceted arrowhead in a brass setting
    shape = [(0,1),(-.63,-.21),(0,-1),(.63,-.21)]
    polygon('Bezel',[(x+r*u,z+r*v) for u,v in shape], y,.049,brass,.009)
    vs = [(x+r*u*.73,y-.052,z+r*v*.735) for u,v in shape]
    vs.append((x,y-.053-r*.32,z))
    obj = mesh('Thorn',vs,[(i,(i+1)%4,4) for i in range(4)],jade)
    obj.data.materials.append(moss)
    for i in (0,2):
        obj.data.polygons[i].material_index=1


def link(name,a,b):
    obj=group(name,a)
    delta=V(b)-V(a)
    obj.rotation_euler=delta.to_track_quat('-Z','Y').to_euler()
    return delta.length


# Staggered stance, leather boots with overlapping steel shin guards.
for s in (-1,1):
    group('Trail boots',(.476*s,-.142*s,0),(0,0,21*s))
    plate('Heel',[(.011,0,-.125,.286,.451),(.113,0,-.125,.299,.475)],black,power=.71)
    plate('Boot',[(.109,0,-.126,.301,.476),(.232,0,-.128,.287,.452),
                  (.371,0,-.005,.222,.317),(.74,0,0,.237,.246)],hide,power=.7)
    plate('Toe cap',[(.124,0,-.324,.298,.295),(.214,0,-.323,.283,.28),
                     (.293,0,-.26,.259,.22)],iron,power=.69)
    cord(oval(.129,0,-.326,.298,.296,power=.69),.022,brass,loop=True)
    cord(oval(.287,0,-.27,.259,.23,power=.69),.017,gold,loop=True)
    for i in range(3):
        z=.348+.139*i
        x=-.012*i*s
        plate('Greave',[(z,x,0,.265,.316),(z+.18,x,0,.254,.288)],iron,n=12,dip=.046)
        cord(oval(z,x,0,.266,.319,n=12,dip=.049),.02,brass,loop=True)
    plate('Breeches',[(.637,-s*.026,0,.227,.244),(.981,-s*.05,.024,.286,.291),
                      (1.543,-s*.176,.14*s,.317,.334)],night)
    plate('Boot strap',[(.684,-s*.03,0,.286,.309),(.794,-s*.03,0,.287,.314)],buff)
    for a in (-.92,.92):
        stud((-.03*s+.294*sin(a),-.318*cos(a),.743))
    ball('Knee',(-.048*s,-.137,.944),(.283,.266,.273),hide)
    for sc,mat,y in [(1,brass,-.327),(.854,blue,-.366)]:
        polygon('Knee guard',[(u*sc-.048*s,.957+v*sc) for u,v in
                              [(0,-.262),(.201,-.082),(.209,.136),(0,.216),(-.209,.136),(-.201,-.082)]],y,.055,mat,.025)
    cord([(-.046*s+u,-.42,.945+v) for u,v in [(-.126,-.024),(0,.092),(.126,-.024)]],.021,gold)


# Swept half-cloak. Pitched points and a double border echo the hood.
group('Raven mantle')
def cape(u,t):
    flare=.617+t*.664
    x=u*flare-.34*t*t
    y=.492+.398*t-(.281+.391*t)*u*u+(.054+.038*t)*cos(4*pi*u+1.88*t)
    z=2.587-2.312*t+(abs(u)*.58+.138*abs(sin(3*pi*u)))*t**4
    return x,y,z


us=steps(-1,1,96)
ts=steps(0,1,32)
piece('Cloak',[[cape(u,t) for u in us] for t in ts],pine,.049)
for u in (-1,1):
    cord([cape(u,t) for t in ts],.027,brass)
for t,m,r in [(1,brass,.028),(.948,gold,.012)]:
    cord([(x,y+.022,z) for x,y,z in (cape(u,t) for u in us)],r,m)


def embroider(path,m=brass,width=.014):
    points=[]
    for (a,t),(c,v) in zip(path,path[1:]):
        for k in steps(0,1,12)[:-1]:
            x,y,z=cape(a+(c-a)*k,t+(v-t)*k)
            points.append((x,y+.035,z))
    cord(points,width,m,'Goldwork')


for s in (-1,1):
    embroider([(0,.907),(.232*s,.709),(.411*s,.592),(.507*s,.292)],gold)
    embroider([(0,.888),(.021*s,.638),(.116*s,.718),(0,.841)])
    for i in range(3):
        u=s*(.247+i*.066)
        t=.697-i*.057
        embroider([(u,t),(u+.041*s,t-.053),(u+.17*s,t-.096),(u+.105*s,t-.024),(u,t)])
    for i in (1,2):
        u=i*s/3
        embroider([(u,.925),(u-.034,.877),(u,.82),(u+.034,.877),(u,.925)])

# Brigandine, split coat, belt and utility pouches
group('Brigandine')
plate('Tunic',[(1.185,0,0,.735,.468),(1.684,0,0,.515,.392),
               (2.262,0,0,.7,.453),(2.52,0,0,.484,.336)],night)
for i in range(3):
    z=1.16+.157*i
    w=.769-i*.061
    plate('Tassets',[(z,0,0,w,.484),(z+.184,0,0,w-.059,.446)],iron,dip=.071,power=.79)
    cord(oval(z,0,0,w,.49,dip=.071,power=.79),.016,brass,loop=True)
for i in range(3):
    z=1.736+.188*i
    w=.546+.089*i
    plate('Lamellar armour',[(z,0,0,w,.436+i*.032),(z+.244,0,0,w+.073,.476+i*.029)],iron,dip=.092)
    cord(oval(z,0,0,w,.441+i*.032,dip=.092),.023,bronze,loop=True)
plate('Belt',[(1.484,0,0,.651,.493),(1.697,0,0,.601,.48)],hide,power=.79)
for z,w in [(1.49,.657),(1.697,.603)]:
    cord(oval(z,0,0,w,.493,power=.79),.018,brass,loop=True)
for i in [-2,-1,1,2]:
    stud((i*.186,-.496+i*i*.015,1.591))
ring(0,-.525,1.591,.132,.029,brass)
thorn(0,-.546,1.591,.133)
for s in (-1,1):
    group('Hip pouch',(s*.635,-.304,1.384),(0,-s*11,s*45))
    plate('Satchel',[(-.176,0,0,.16,.102),(-.132,0,0,.204,.122),(.19,0,0,.192,.109)],hide,power=.5)
    polygon('Flap',[(-.195,.181),(-.198,.007),(0,-.077),(.198,.007),(.195,.181)],-.104,.058,buff,.021)
    stud((0,-.163,.011),.041)
    for x in (-.1,.1):
        cord([(x,-.103,.202),(x,-.093,.251),(x,.092,.251)],.033,hide)


# A tilted case of bolts just outside the hood silhouette.
group('Quiver',(.526,.738,2.379),(7,29,0))
plate('Quiver', [(-1.234,0,0,.169,.169),(.725,0,0,.286,.286)],hide,n=16)
for z,r,h in [(-1.22,.184,.107),(-.994, .193,.061),(.391,.292,.06),(.589,.312,.148)]:
    plate('Band',[(z,0,0,r,r),(z+h,0,0,r,r)],brass,n=16)
    cord(oval(z+h,0,0,r,r,n=16),.018,gold,loop=True)
# Tie downs and bronze chevrons on the reverse.
for z in (-.876,.184):
    r=.241+.062*z
    plate('Baldric',[(z,0,0,r,r),(z+.104,0,0,r+.005,r+.005)],buff,n=16)
    cord(oval(z,0,0,r,r,n=16),.014,brass,loop=True)
    cord([(0,-r,z+.039),(-.081,-.357,z+.052)],.076,hide)
for i in range(3):
    z=-.173*i
    cord([(.204*sin(t),(.249+z*.061)*cos(t),z-.123+.189*abs(t))
          for t in steps(-.89,.89,18)],.018,brass)
plate('Liner',[(.734,0,0,.269,.269),(.746,0,0,.269,.269)],black)
for i,(x,y,height) in enumerate([(-.168,-.074,1.543),(-.091,.137,1.657),(.047,-.145,1.534),(.145,.103,1.582),(.189,-.038,1.388)]):
    dx=x*.885
    cord([(x,y,.729),(x+dx,y*1.42,height)],.033,ebony)
    cord([(x+dx*.85,y*1.367,height-.095),(x+dx,y*1.42,height)],.038,gold)
    for s in (-1,1):
        base=x+dx
        points=[(base,height-.061),(base+.086*s,height+.023),
                (base+.077*s-dx*.319,height-.285),(base-dx*.476,height-.415)]
        polygon('Fletching',points,y*1.4,.028,garnet if i%2==0 else fletch,.006)

# Neck folds, shoulder shawl and brooch
group('Gorget')
for i,m in enumerate((night,pine,moss)):
    z=2.326+.125*i
    w=.936-.137*i
    plate('Cowl',[(z,0,0,w,.58),(z+.111,0,0,w-.012,.62),(z+.199,0,0,w-.154,.501)],m,.025,dip=.278-.044*i,n=32)
    cord(oval(z+.004,0,0,w,.598,dip=.278-.044*i,n=32),.022,brass if i==0 else night,loop=True)
ring(-.322,-.594,2.308,.143,.031,gold)
ball('Clasp',(-.322,-.563,2.308),(.155,.04,.155),iron)
thorn(-.322,-.619,2.308,.124)


# A pointed hood formed as successive sections from the opening to the tail.
head=group('Hood',(0,-.048,3.165),(1,0,10))
ball('Dark face',(0,-.29,-.009),(.588,.407,.623),shade)
arrays=steps(0,tau,80)
def hood_point(a,row):
    y,w,h,z,v,lip=row
    c=cos(a)
    crest=max(0,c)**8
    folds=.022*sin(7*a+.42)+.017*sin(4*a-.61)
    x=w*sin(a)*(1+folds)
    return (x,y-lip*crest+.079*(1-abs(c))+.046*max(-c,0),z+h*c+v*crest)


profile=[(-.607,.575,.469,-.016,-.168,.243),(-.64,.627,.533,-.015,-.16,.211),
         (-.653,.706,.643,-.016,-.131,.122),(-.511,.739,.711,-.035,-.074,.092),
         (-.295,.751,.777,-.025,.008,.052),(-.061,.726,.778,.013,.148,.035),
         (.189,.701,.708,.069,.184,.036),(.401,.645,.61,.121,.222,.034),
         (.602,.536,.482,.228,.223,.023),(.761,.392,.335,.321,.204,.022),
         (.917,.186,.179,.435,.127,.023),(1.064,.009,.009,.382,.014,0)]
hood_rings=[[hood_point(a,row) for a in arrays[:-1]] for row in profile]
hood=smooth(loft('Peaked hood',hood_rings,pine,0,False))
lining=hood.modifiers.new('Hem','SOLIDIFY')
lining.thickness=.043
for i,r,m in [(0,.041,night),(1,.029,gold),(2,.016,brass)]:
    cord(hood_rings[i],r,m,loop=True)
for s in (-1,1):
    for k in (7,17):
        cord([hood_point(s*k*tau/80,row) for row in profile[2:]],.014,moss)
    # Tailored angular eye slit and a cloth half-mask.
    path=[(.088,-.695,.033,.04),(.182,-.669,.067,.93),(.298,-.633,.122,1),(.425,-.546,.199,.05)]
    for r,m in [(.051,glint),(.032,spark)]:
        cord([(s*x,y+(.012 if m==glint else -.012),z,k) for x,y,z,k in path],r,m)
    cord([(s*.024,-.824,.329),(s*.142,-.803,.397),(s*.313,-.674,.446),(s*.445,-.518,.43)],
         .021,brass)
    for j in range(3):
        x=.188+.097*j
        cord([(s*(x-.028),-.794+j*.056,.417+.021*j),
              (s*(x+.029),-.748+j*.058,.489+.022*j)],.014,gold)
thorn(0,-.827,.44,.142)
for j in range(3):
    z=-.459+.108*j
    rows=[]
    for v in (0,.45,1):
        rows.append([(u*.532,-.723+.294*u*u-.023*sin(pi*v)+.017*(2-j),
                      z+v*.17+.091*(1-abs(u))-.072*abs(u)+.08*u*u) for u in steps(-1,1,28)])
    piece('Veil',rows,night if j==2 else pine)
cord([(u*.532,-.737+.294*u*u,.018-.163*abs(u)+.08*u*u) for u in steps(-1,1,28)],.017,brass)
for s in (-1,1):
    for i in (0,1):
        cord([(s*.025,-.743+.016*i,-.104-.111*i),(s*.248,-.689+.016*i,-.158-.111*i),
              (s*.444,-.557+.016*i,-.171-.111*i)],.012,moss)

# Half pauldrons and layered feathers
for s in (-1,1):
    group('Wing guard',(.759*s,.011,2.308),(0,-s*24,0))
    for i in range(3):
        z=-.363+i*.151
        w=.35+.034*i
        plate('Wing',[(z,0,0,w,.435),(z+.124,0,0,w-.01,.429),
                      (z+.24,0,0,w*.63,.286),(z+.294,0,0,.101,.127)],iron if i!=1 else blue,dip=.082)
        cord(oval(z,0,0,w,.437,dip=.082),.023,brass,loop=True)
    for i in (-1,0,1):
        x=i*.142
        y=-.443+abs(i)*.039
        cord([(x-.065,y,.021),(x,y-.011,-.077),(x+.065,y,.021)],.014,gold)
    stud((0,-.44,.048),.046)

# Crossbow local X follows the stock. The two hand positions are attached to its frame.
origin=V((-.077,-1.028,1.847))
rotation=(28,13,-39)
basis=Euler(tuple(map(radians,rotation))).to_matrix()
for s in [-1,1]:
    wrist=origin+basis@V((-.49 if s<0 else .588,0,-.21))
    elbow=V((s*.999,-.154 if s<0 else -.319,1.719))
    a=link('Sleeve',(s*.702,0,2.266),elbow)
    ball('Leather sleeve',(0,0,-a*.634),(.241,.24,a*.596),hide)
    ball('Elbow',(0,0,-a),(.258,.256,.24),night)
    length=link('Vambrace',elbow,wrist)
    plate('Bracer',[(-length+.027,0,0,.154,.16),(-.115,0,0,.257,.261),(.003,0,0,.239,.237)],iron,n=14)
    for t in (.135,.71):
        r=.184+.112*t
        z=length*(t-1)
        plate('Band',[(z,0,0,r,r),(z+.075,0,0,r,r)],buff)
        cord(oval(z,0,0,r,r),.019,brass,loop=True)
    group('Glove',wrist,rotation)
    ball('Glove',(0,0,0),(.224,.17,.158),hide)
    for j in range(4):
        x=.095*(j-1.5)
        ball('Finger',(x,-.126,.023),(.066,.094,.119),buff)
        ball('Scale',(x,-.203,.012),(.054,.042,.065),iron)
    ball('Thumb',(-s*.134,.035,.087),(.088,.091,.135),hide,31*s)


group('Briar crossbow',origin,rotation)
def stock(name,sections,mat):
    return loft(name,[[(x,u*w,z+v*h) for u,v in [(-.7,-1),(.7,-1),(1,-.63),(1,.65),
                                               (.74,1),(-.74,1),(-1,.65),(-1,-.63)]]
                     for x,w,z,h in sections],mat,.012)


stock('Walnut',[(-1.137,.132,-.041,.207),(-.792,.124,-.023,.148),(-.541,.116,0,.095),
                (-.361,.128,0,.137),(.919,.147,0,.132),(1.385,.11,0,.103)],ebony)
for x,w,z,h,dx in [(-1.153,.155,-.041,.222,.081),(-.806,.143,-.03,.166,.076),
                   (-.367,.149,0,.15,.102),(.275,.157,0,.151,.065),(1.201,.153,0,.146,.163)]:
    stock('Mount',[(x,w,z,h),(x+dx,w,z,h)],brass)
stock('Rail',[(-.408,.084,.155,.027),(1.426,.089,.155,.027)],iron)
plate('Grip',[(-.38,-.48,0,.087,.077),(-.056,-.449,0,.11,.094)],hide)
for s in (-1,1):
    cord([(-.202,s*.138,-.032),(.047,s*.14,.055),(.225,s*.139,-.034)],.022,gold)
    stud((.043,s*.152,-.033),.046,jade)
    cord([(.393,s*.15,0),(.756,s*.151,.043),(1.089,s*.145,-.015)],.016,gold)

# Recurved, tapered limbs with a raised centre rib

for s in (-1,1):
    sections=[(1.133,0,.174,.119),(1.18,.225,.153,.117),(1.19,.42,.134,.091),
              (1.12,.598,.098,.079),(.896,.875,.086,.069),(.791,1.07,.078,.058),
              (.819,1.194,.062,.054),(.964,1.356,.014,.009)]
    def limb(section):
        x,y,w,h=section
        return [(x+w*cos(a),s*y,h*sin(a)) for a in steps(0,-s*tau,8)[:-1]]
    loft('Carved limb',[limb(row) for row in sections],iron,.012)
    for direction in (-1,1):
        cord([(x+w*direction*.87,s*y,h*.55,.18 if y>1.3 else 1)
              for x,y,w,h in sections],.02,gold)
    for i in (1,3,6):
        x,y,w,h=sections[i]
        loft('Binding',[limb((x,slice_y,w+.017,h+.019)) for slice_y in (y-.043,y+.042)],brass,.011)
    cord([(.798,s*1.172,.028),(-.221,0,.196)], .011,fletch,'String')
    stud((1.167,s*.33,.104),.065,gold)
stock('Bolt',[(-.249,.032,.213,.032),(1.527,.032,.213,.032)],buff)
stock('Arrowhead',[(1.447,.061,.213,.061),(1.544,.118,.213,.081),(1.875,.003,.213,.003)],edge)
for s in (-1,1):
    cord([(-.216,s*.046,.248),(.081,s*.037,.227)],.042,garnet)
    cord([(1.533,s*.104,.229),(1.846,0,.215)],.01,iron)

render('ThornWarden.blend',4.24,62,offset=0,center=2.074,scale=4.91,flank_x=.4)
