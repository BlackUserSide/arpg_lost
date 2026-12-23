"""Barrow miniatures. Pass the role after the render mode."""
import sys
from pathlib import Path
from math import sin, cos, pi, tau, radians
import bpy as b
from mathutils import Vector as V

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from miniature import (root, group, material, iron, brass, bronze, hide, mesh, ball, loft,
                       oval, plate, cord, polygon, render, args)

role=args[2]
name,height={
    'warrior': ('BarrowGuard',62),
    'archer': ('BarrowHunter',58),
    'minion': ('BarrowWretch',52),
    'shieldbearer': ('BarrowBulwark',66),
    'bone_thrower': ('BarrowSlinger',56),
    'gravedigger': ('BarrowSexton',58),
    'cultist': ('BarrowAcolyte',62),
    'necromancer': ('BarrowSovereign',108),
}[role]
root.name=name
guard=role=='warrior'
hunter=role=='archer'
runner=role=='minion'
heavy=role=='shieldbearer'
special=role in ('bone_thrower','gravedigger','cultist','necromancer')
if special:
    import coven
bone=material('Weathered ivory',(.528,.363,.211),.045,.58)
ivory=material('Worn edges',(.719,.541,.335),.035,.535)
joint=material('Cavity',(.106,.045,.019),.03,.75)
pit=material('Shadow',(.002,.001,.003),0,.99)
flame=material('Witchfire',(1,.029,.006),glow=4)
hot=material('Embers',(1,.29,.019),glow=8)
rust=material('Cold iron',(.049,.062,.079),.78,.47)
steel=material('Edge',(.285,.305,.319),.85,.32)
claret=material('Burial shroud',(.199,.009,.022),0,.68)
lining=material('Worn linen',(.219,.11,.058),0,.67)
if heavy:
    from shieldbearer import equip, indigo


def smooth(obj):
    for face in obj.data.polygons:
        face.use_smooth=True
    return obj


def points(a,b,n):
    return [a+(b-a)*i/n for i in range(n+1)]


def bead(p,r,m=bone):
    return ball('Knuckle',p,(r,r,r),m)


def cut(obj,tool):
    mod=obj.modifiers.new('Carve','BOOLEAN')
    mod.operation='DIFFERENCE'
    mod.object=tool
    b.context.view_layer.objects.active=obj
    b.ops.object.modifier_apply(modifier=mod.name)
    b.data.objects.remove(tool,do_unlink=True)


# Deep asymmetric eye sockets and paired nasal cavities
skull=group('Skull',(0,-.278 if runner else -.119,3.181),(6 if runner else 1,3,8))
if special:
    coven.face(role,skull)
    if role in ('cultist','necromancer'):
        flame,hot=coven.soul,coven.spark
cranium=plate('Cranium',[
    (-.465,0,-.31,.315,.303),(-.352,0,-.156,.42,.471),(-.24,0,-.041,.59,.577),
    (-.123,0,0,.632,.614),(.064,0,.021,.669,.653),(.206,0,.035,.691,.674),
    (.394,0,.065,.657,.63),(.568,0,.087,.534,.545),(.687,0,.085,.36,.377),
    (.743,0,.084,.128,.141),(.752,0,.08,.035,.041)],bone,0,n=40,power=.84)
for s in (-1,1):
    cut(cranium,ball('Recess',(s*.303,-.572,-.031),(.25,.296,.192),pit,-s*19))
    cut(cranium,ball('Recess',(s*.049,-.626,-.236),(.053,.152,.115),pit,-s*15))
    ball('Socket',(s*.303,-.418,-.035),(.218,.111,.163),pit,-s*17)
    ball('Cinder',(s*.277,-.539,-.028),(.068,.031,.063),flame)
    ball('Core',(s*.277,-.569,-.028),(.033,.017,.045),hot)
    ball('Nose',(s*.049,-.559,-.235),(.048,.042,.092),pit,-s*15)
    ball('Cheekbone',(s*.465,-.365,-.234),(.169,.133,.088),bone,-s*19)
    cord([(s*x,y,z,k) for x,y,z,k in [(.057,-.623,.095,.42),(.177,-.627,.111,.99),
          (.371,-.559,.186,1),(.557,-.409,.225,.46)]],.052,bone)
smooth(cranium)
bevel=cranium.modifiers.new('Socket rim','BEVEL')
bevel.width=.015
bevel.segments=2
cranium.modifiers.new('Face normals','WEIGHTED_NORMAL')


jaw=-.116 if runner else -.008
ball('Mouth',(0,-.353,-.499+jaw*.5),(.32,.192,.132-jaw*.5),pit)
for i in range(-3,4):
    x=.091*i
    y=-.583+.011*i*i
    if i!=(-2 if runner else 2):
        ball('Incisor',(x,y,-.441+.004*i*i),(.047,.051,.081+(i%2)*.022),ivory,2*i)
    if i!=-1:
        ball('Incisor',(x,y+.011,-.559+.003*i*i+jaw),(.044,.049,.079),bone,-2*i)
plate('Jaw',[(-.658+jaw,0,-.359,.196,.159),(-.616+jaw,0,-.326,.309,.247),
             (-.535+jaw,0,-.328,.334,.217)],bone,power=.74)
for s in (-1,1):
    cord([(s*.259,-.416,-.574+jaw),(s*.396,-.146,-.525+jaw),
          (s*.449,-.126,-.285)],.079,bone)
    bead((s*.454,-.125,-.304),.094)
cord([(.014,-.504,.568,.6),(-.281,-.55,.375),(-.205,-.601,.328),
      (-.278,-.61,.161,.05)],.014,joint)
cord([(-.265,-.546,.384),(-.415,-.481,.388,.1)],.009,joint)


# Tapered long bones
def link(label,a,c):
    delta=V(c)-V(a)
    obj=group(label,a)
    obj.rotation_euler=delta.to_track_quat('-Z','Y').to_euler()
    return delta.length


def limb(a,c,r,label,paired=False):
    length=link(label,a,c)
    for i in (-1,1) if paired else (0,):
        rows=[]
        for t,w in [(0,.46),(.04,.96),(.122,1.07),(.266,.69),(.694,.6),(.896,1.03),(.971,.95),(1,.5)]:
            rows.append((-length*t,r*i*(.37+.31*sin(t*pi)),r*.31*sin(t*pi),r*w*(.473 if paired else 1),r*w*(.66 if paired else .91)))
        smooth(plate('Bone',rows[::-1],bone,0,n=12))
    return length


group('Rib cage')
for i in range(11):
    t=i/10
    plate('Vertebra',[(1.301+.136*i,0,.165-.26*t*t,.134,.14),
                     (1.39+.136*i,0,.165-.26*t*t,.141,.146),
                     (1.433+.136*i,0,.165-.26*t*t,.088,.104)],bone,n=8)
for i in range(5):
    w=[.371,.466,.532,.558,.482][i]
    for s in (-1,1):
        vs=[]
        for a in points(.08,pi-.057,25):
            x=s*w*sin(a)
            y=.298*cos(a)-.035
            z=1.858+.143*i-.153*sin(a*.9)+.074*cos(a)
            vs.append((x,y,z,1 if i>0 else .84))
        cord(vs,.054,bone,'Rib')
        cord([(s*.028,.105,1.882+.143*i),(s*.061,.273,1.91+.143*i)],.061,bone)
plate('Sternum',[(1.745,0,-.31,.043,.044),(2.121,0,-.349,.084,.069),
                  (2.332,0,-.329,.141,.072)],ivory,n=8)
for s in (-1,1):
    cord([(0,-.345,2.296),(.27*s,-.314,2.374),(.618*s,-.093,2.356)],.077,bone)
    ball('Ilium',(s*.273,0,1.348),(.259,.246,.217),bone,27*s)
    bead((s*.617,0,2.318),.195)
plate('Pelvis',[(1.113,0,.036,.247,.21),(1.423,0,0,.495,.29)],bone,n=14)

# Wrapped waist and ragged split cloth
def hem(a,t):
    w=.522+.253*t+.029*cos(8*a)*t
    return (w*sin(a),.026*t-w*.75*cos(a),1.495-t*(.59+.157*cos(7*a)+.061*sin(15*a)))
for j in range(0 if role in ('cultist','necromancer') else 7):
    if runner and j in (1,5):
        continue
    a=(j-3)*tau/7
    rings=[[hem(k,t) for k in points(a-.425,a+.425,16)] for t in points(0,1,6)]
    faces=[(k,k+1,k+18,k+17) for row in range(6) for k in range(row*17,row*17+16)]
    dyed=indigo if heavy else claret
    if special:
        dyed=coven.fabric[role]
    obj=smooth(mesh('Shroud',sum(rings,[]),faces,dyed if j%2 and not runner else hide))
    obj.modifiers.new('Frayed hem','SOLIDIFY').thickness=.024
plate('Belt',[(1.368,0,0,.58,.418),(1.54,0,0,.546,.397)],hide)
for z in (1.387,1.529):
    cord(oval(z,0,0,.578 if z<1.42 else .548,.417 if z<1.42 else .401),.017,bronze,loop=True)
for i in (-2,-1,1,2):
    bead((.161*i,-.409+.017*i*i,1.451),.028,brass)
polygon('Buckle',[(0,1.314),(.149,1.471),(0,1.611),(-.147,1.471)],-.405,.061,brass)
polygon('Inset',[(0,1.386),(.081,1.466),(0,1.552),(-.081,1.466)],-.467,.018,rust)

for s in (-1,1):
    knee=(s*.453,-.167-s*.129,.835)
    ankle=(s*.497,.061-s*.227,.195)
    if role in ('cultist','necromancer'):
        knee=(s*.356,-.108,.835)
    if heavy:
        knee=(s*.539,-.194-s*.196,.835)
        ankle=(s*.601,.067-s*.337,.195)
    limb((s*.283,0,1.374),knee,.146,'Femur')
    length=limb(knee,ankle,.131,'Shin',True)
    if guard or heavy or (hunter and s==1):
        plate('Greave',[(-length+.08,0,0,.154,.151),(-.282,0,0,.162,.175),
                        (-.141,0,0,.211,.207)],rust,dip=.042,n=10)
        for z,r in [(-length+.084,.161),(-.149,.216)]:
            cord(oval(z,0,0,r,r,dip=.04,n=10),.02,brass,loop=True)
    else:
        for j in range(3):
            z=-.426+.062*j
            plate('Binding',[(z,0,0,.166,.129),(z+.064,0,0,.161,.144)],lining)
    group('Knee',knee)
    ball('Patella',(0,-.067,0),(.149,.117,.158),bone)
    if heavy:
        for size,mat,y in [(1,brass,-.116),(.86,iron,-.175)]:
            polygon('Knee plate',[(x*size,z*size) for x,z in
                    [(0,-.29),(.23,-.07),(.195,.145),(0,.212),(-.195,.145),(-.23,-.07)]],
                    y,.064,mat,.021)
        bead((0,-.236,.006),.044,brass)
    group('Foot',ankle,(0,0,19*s))
    ball('Heel',(0,.035,-.045),(.147,.184,.139),bone)
    for i in range(-2,3):
        y=-.433+.023*i*i
        x=.092*i
        cord([(x*.52,0,-.059),(x*.87,y*.746,-.111),(x,y,-.123)],.046,bone)
        ball('Toe',(x,y,-.131),(.049,.085,.055),ivory)


for s in (-1,1):
    elbow=(s*.94,-.091,1.849)
    wrist=(s*.988,-.654,1.544)
    if runner:
        elbow=(s*.842,-.447,1.921)
        wrist=(s*.656,-.957,2.188+s*.153)
    elif hunter:
        wrist=(s*.512,-.966-.339*s,1.817-.093*s)
    elif heavy:
        elbow=(s*1.025,-.104,1.814)
        wrist=(-1.244,-.703,1.622) if s<0 else (.757,-.792,1.495)
    elif special:
        elbow,wrist,rotation,open_hand=coven.pose(role,s)
    limb((s*.609,0,2.342),elbow,.133,'Upper arm')
    if role in ('cultist','necromancer'):
        coven.sleeve(role)
    length=limb(elbow,wrist,.119,'Forearm',True)
    if not runner:
        plate('Cuff',[(-length+.043,0,0,.155,.149),(-.203,0,0,.192,.165)],hide)
        for z,r in [(-length+.054,.159),(-.203,.19)]:
            cord(oval(z,0,0,r,r*.928),.023,brass,loop=True)
    if special:
        group('Hand',wrist,rotation)
    elif heavy:
        group('Grasp',wrist,(-9,69,-9) if s<0 else (0,-90,0))
    else:
        group('Hand',wrist,(17 if runner else 0,0,-23 if hunter else 0))
    bead((0,0,0),.128)
    if runner or (guard and s>0) or (special and open_hand):
        for i in range(4):
            x=(i-1.5)*.092
            cord([(x*.35,0,0),(x,-.134,.015),(1.25*x,-.241,.096),(1.21*x,-.342,.021),(1.15*x,-.366,-.047,.54)],.037,bone)
            bead((x*1.25,-.241,.096),.046)
        cord([(-.043*s,-.048,0),(-s*.208,-.13,.069),(-.217*s,-.164,.172)],.046,bone)
    else:
        for j in range(4):
            x=(j-1.5)*.081
            cord([(x,0,.023),(x,-.099,-.018),(x,-.132,-.122),(x,-.024,-.161)],.039,ivory)
        cord([(-s*.075,0,.073),(-s*.15,-.081,.097),(-s*.08,-.163,.038)],.052,bone)

if special:
    coven.equip(role,skull,bone,ivory,steel,rust)
elif heavy:
    equip(bone,ivory,steel,rust)
elif guard:
    group('Sallet',(0,-.103,3.174),(1,3,8))
    plate('Iron cap',[(.241,0,.032,.739,.739),(.43,0,.053,.728,.707),(.627,0,.063,.616,.601),
                       (.776,0,.053,.39,.401),(.848,0,.043,.117,.145)],rust,n=20)
    plate('Rim',[(.191,0,.033,.753,.765),(.326,0,.033,.758,.758)],iron,dip=.023)
    for z in (.195,.327):
        cord(oval(z,0,.033,.766,.767,dip=.023),.028,brass,loop=True)
    for a in points(-pi,pi,14)[:-1]:
        bead((.763*sin(a),.033-.764*cos(a),.252),.036,brass)
    for i in (-1,1):
        polygon('Visor',[(i*x,z) for x,z in [(.535,-.185),(.716,-.066),(.753,.223),(.539,.236)]],-.132,.224,rust,.029)
        bead((i*.647,-.361,.066),.058,brass)
    cord([(0,-.723,.242),(0,-.67,.446),(0,-.543,.653),(0,-.343,.802),
          (0,.041,.875),(0,.432,.789),(0,.684,.554),(0,.777,.313)],.074,bronze)
    polygon('Crown',[(0,.135),(.131,.28),(0,.437),(-.131,.28)],-.737,.042,brass)
    group('Shoulder plate',(.668,0,2.32),(0,-23,0))
    for j in range(2):
        z=-.29+.164*j
        plate('Lame',[(z,0,0,.365,.367),(z+.135,0,0,.367,.356),
                     (z+.269,0,0,.251,.24),(z+.323,0,0,.133,.112)],rust,dip=.074,n=12)
        cord(oval(z,0,0,.374,.375,dip=.069,n=12),.025,brass,loop=True)
    for i in (-1,0,1):
        ball('Spike',(i*.162,-.09,.173),(.063,.063,.128),steel,21*i)
    group('Chipped sword',(-.99,-.699,1.474),(-19,42,-13))
    plate('Grip',[(-.313,0,0,.072,.076),(.338,0,0,.071,.072)],hide)
    bead((0,0,.343),.116,brass)
    polygon('Guard',[(-.367,-.417),(-.342,-.213),(0,-.26),(.359,-.213),(.375,-.429),
                     (.229,-.347),(0,-.409),(-.236,-.347)],.068,.145,bronze,.022)
    polygon('Blade',[(-.139,-.343),(-.19,-.8),(-.116,-.848),(-.19,-.865),(-.227,-1.405),
                     (-.165,-1.439),(-.216,-1.463),(-.161,-1.927),(.221,-1.486),
                     (.194,-1.181),(.119,-1.114),(.18,-1.121),(.133,-.343)],.042,.102,steel,.016)
    polygon('Fuller',[(-.11,-.344),(-.078,-1.585),(.134,-1.39),(.088,-.344)],-.058,.024,rust)
    bead((0,-.087,-.304),.086,brass)

elif hunter:
    group('Hood',(0,-.115,3.181),(0,3,8))
    angles=points(0,tau,48)[:-1]
    loops=[]
    for y,w,h,peak in [(-.537,.681,.73,-.285),(-.424,.784,.793,-.119),
                       (-.046,.826,.848,.018),(.448,.763,.739,.2),(.801,.416,.54,.28),(1.07,.041,.051,0),(1.103,.002,.002,0)]:
        loops.append([(w*sin(a),y-.201*max(0,cos(a))**4*min(1,w/.61),.026+h*cos(a)+peak*max(0,cos(a))**5) for a in angles])
    obj=smooth(loft('Hood',loops,claret,0,False))
    obj.modifiers.new('Lining','SOLIDIFY').thickness=.058
    cord(loops[0],.045,hide,loop=True)
    cord(loops[1],.017,bronze,loop=True)
    group('Quiver',(.514,.516,2.39),(-2,37,0))
    plate('Case',[(-.924,0,0,.158,.16),(.691,0,0,.247,.249)],hide)
    cord(oval(.681,0,0,.25,.25),.036,brass,loop=True)
    for z,r in [(-.84,.174),(-.72,.179),(.481,.242)]:
        cord(oval(z,0,0,r,r),.021,bronze,loop=True)
    for i in (-1,0,1):
        x=.135*i
        z=1.326-.144*i*i
        cord([(x,0,.663),(x*1.63,0,z)],.034,bronze)
        polygon('Flights',[(x*1.63-.087,z),(x*1.63+.087,z),(x*1.419,z-.315)],0,.042,lining)
    group('Short crossbow',(0,-.995,1.851),(18,8,-36))
    polygon('Stock',[(-.989,.039),(-.98,-.157),(-.566,-.093),(.938,-.103),(.938,.079)],.109,.218,hide)
    cord([(-.311,0,.11),(1.191,0,.11)],.035,lining)
    for s in (-1,1):
        cord([(.815,0,0),(.864,s*.358,0),(.487,s*.981,0),(.581,s*1.12,0,.32)],.085,rust)
        cord([(.823,0,.08),(.864,s*.358,.08),(.487,s*.981,.061),(.581,s*1.12,0,.12)],.017,brass)
        cord([(.51,s*1.028,.012),(-.29,0,.114)],.012,lining)
    polygon('Broadhead',[(1.023,.014),(1.329,.114),(1.026,.203)],.054,.107,steel)
    for x in (-.751,-.254,.411,.773):
        cord([(x,.117,-.116),(x,-.113,-.116),(x,-.113,.089),(x,.111,.089)],.029,brass,loop=True)

else:
    group('Manacles')
    for s in (-1,1):
        group('Manacle',(s*.695,-.873,2.149+s*.153),(-62,0,s*19))
        plate('Shackle',[(-.067,0,0,.184,.182),(.053,0,0,.192,.19)],rust)
        cord(oval(.046,0,0,.192,.19),.022,bronze,loop=True)
        group('Chain')
        for i in range(3):
            x=s*.858
            z=2.092+.153*s-.119*i
            cord([(x+.061*sin(a)*(i%2),-.846+.054*sin(a)*(1-i%2),z+.093*cos(a))
                  for a in points(0,tau,16)[:-1]],.022,bronze,loop=True)

if special:
    render(name+'.blend',**coven.studio[role],pixel_height=height,resolution=960,samples=14)
elif heavy:
    render(name+'.blend',4.46,height,offset=.12,center=2.17,scale=5.26,flank_x=.19,
           resolution=1080,samples=18)
else:
    render(name+'.blend',4.07 if guard else (4.06 if hunter else 3.94),height,
           offset=.205 if guard else (-.112 if hunter else 0),center=2.018,scale=4.94,flank_x=.337 if hunter else .132,resolution=912,samples=14)
