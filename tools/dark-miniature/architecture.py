"""Bake original modular scenery. Coordinates are in metres at 100 game pixels per metre."""
import sys
from pathlib import Path
from math import pi, sin, cos, tau, radians
from random import Random
import bpy as b
from mathutils import Vector

sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from miniature import (args, out, scene, root, material, iron, bronze, brass, gold, hide,
                       mesh, ball, plate, oval, cord, ring, polygon, finish)

zone=args[1]
crypt=zone=='crypt'
rng=Random(776 if crypt else 355)
scene.world=b.data.worlds.new('Twilight')
scene.world.color=(.29,.34,.51) if crypt else (.32,.298,.26)
stone=(.128,.151,.19) if crypt else (.38,.257,.148)
def rock(name,k):
    return material(name,tuple(k*v for v in stone),0,.74)
wall=[rock('Ashlar',k) for k in (.74,.81,.92,1,1.09)]
trim=rock('Worn rim',1.53)
dark=rock('Foundation',.46)
shadow=rock('Mortar',.21)
metal=material('Patinated copper',(.045,.107,.105),.62,.49)
cloth=material('Brocade',(.147,.012,.043) if crypt else (.009,.092,.098),0,.82)
leaves=[material('Ivy',c,0,.7) for c in [(.047,.076,.018),(.135,.169,.032),(.199,.276,.043)]]
ember=material('Flame',(.061,1,.75) if crypt else (1,.188,.01),glow=4)
core=material('Fire heart',(.49,1,.95) if crypt else (1,.704,.15),glow=7)
void=material('Passage',(.002,.003,.007),0,.96)


def box(pos,dims,m,bev=.018):
    x,y,z=pos
    a,d,h=[v/2 for v in dims]
    v=[(x+i*a,y+j*d,z+k*h) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    faces=[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
    return mesh('Stone',v,faces,m,bev)


def light(pos,power,color,size=0):
    b.ops.object.light_add(type='AREA' if size else 'POINT',location=pos)
    ob=b.context.object
    ob.data.energy=power
    ob.data.color=color
    if size:
        ob.data.size=size
        ob.rotation_euler=(Vector((0,0,.48))-ob.location).to_track_quat('-Z','Y').to_euler()
    else:
        ob.data.shadow_soft_size=.24
        ob.parent=root


def fire(x,y,z,r):
    plate('Bowl',[(z-.13,x,y,r*.49,r*.49),(z,x,y,r,r)],iron,n=10)
    for h,w in [(0,1),(-.109,.61)]:
        cord(oval(z+h,x,y,r*w,r*w,n=10),.018,brass,loop=True)
    for i in range(7):
        a=i*tau/7
        u=x+.59*r*sin(a)
        v=y+.59*r*cos(a)
        height=r*(.59+.66*rng.random())
        plate('Flame',[(z-.016,u,v,r*.41,r*.41),(z+.05,u,v,r*.32,r*.32),
            (z+height,u+.036,v,.002,.002)],ember,.002,n=6)
    plate('Core',[(z,x,y,.084,.084),(z+.112,x,y,.061,.063),(z+.234,x+.04,y,.001,.001)],core,n=8)
    light((x,y,z+.096),13,(.04,1,.82) if crypt else (1,.27,.032))


def ivy(x,y,z,n):
    if crypt:
        return
    for j in range(n):
        v=x+rng.uniform(-.18,.18)
        pts=[]
        for i in range(rng.randrange(5,16)):
            v+=rng.uniform(-.038,.038)
            h=z-.045*i
            pts.append((v,y,h))
            k=(-1)**i
            r=rng.uniform(.024,.066)
            ball('Ivy',(v+r*.5*k,y-.021,h),(r*.68,.022,r),rng.choice(leaves),-41*k)
        cord(pts,.009,leaves[0])


def sigil(x,y,z,r):
    ring(x,y,z,r,.009,brass)
    for i in range(8):
        a=i*tau/8
        length=r*(1.62 if i%2==0 else 1.21)
        polygon('Sunburst',[(x+sin(t)*w,z+cos(t)*w) for t,w in
                [(a-.32,r*.69),(a,length),(a+.32,r*.69),(a,r*.41)]],y,.013,gold,.003)
    ball('Gem',(x,y-.015,z),(r*.347,.017,r*.347),gold)


def banner(x,y,z):
    box((x,y,z),(.786,.048,.048),brass)
    for s in (-1,1):
        ball('Finial',(x+s*.392,y,z),(.053,.047,.053),gold)
    def point(t,u):
        return (x+.305*t,y-.036-.038*cos(t*9)*(.51+u*.45),z-u*(.992-.224*abs(t)))
    rows=[[point(j/18,u/10) for j in range(-18,19)] for u in range(11)]
    panel=mesh('Pennant',sum(rows,[]),[(i,i+1,i+38,i+37) for i in range(370) if i%37<36],cloth)
    panel.modifiers.new('Silk','SOLIDIFY').thickness=.017
    for s in (-1,1):
        cord([point(s*.927,u*.094) for u in range(11)],.014,brass)
        for t in (.32,.83):
            box((x+s*t*.305,y-.019,z-.012),(.057,.073,.113),bronze)
    for u in (.883,.951):
        cord([point(j/18,u) for j in range(-18,19)],.012,gold)
    sigil(x,y-.096,z-.423,.153)


def rampart(kind):
    # Width projects to 200 pixels. Both ends meet under a freestanding pier.
    width=2**1.5
    for row in range(6):
        cuts=[-.5]+[i/5-.5+.098*(row%2) for i in range(1,5)]+[.5]
        for i,(a,d) in enumerate(zip(cuts,cuts[1:])):
            if kind==1 and row>=4 and (i==2 or (i==1 and row==5)):
                continue
            box(((a+d)*width*.5,.117+rng.uniform(-.007,.009),.099+row*.195),
                ((d-a)*width-.002,.242,.194),rng.choice(wall),.016)
    for z,h,w,m in [(.054,.107,.414,dark),(.131,.046,.436,trim),(.192,.079,.342,wall[2]),
                     (.25,.032,.327,bronze)]:
        box((0,.097,z),(width,w,h),m,.009)
    for j in range(5):
        if kind==1 and j in (1,2):
            continue
        x=(j-2)*width/5
        for z,h,w,m in [(1.16,.057,.31,dark),(1.23,.097,.392,trim)]:
            box((x,.105,z),(width/5-.003,w,h),m,.011)
    if kind==1:
        for _ in range(17):
            x=rng.uniform(-.77,.17)
            box((x,rng.uniform(.045,.168),.818 if x>-.279 else 1.005),
                (rng.uniform(.074,.165),.131,rng.uniform(.095,.201)),rng.choice(wall))
        ivy(-.11,-.072,.804,6)
        ivy(.854,-.119,1.253,3)
    elif kind==0:
        banner(.006,-.108,1.236)
        ivy(-.774,-.107,1.267,5)
    else:
        for x in (-.687,.687):
            for s in (-1,1):
                box((x+s*.298,-.036,.55),(.097,.13,.597),dark)
            polygon('Blind arch',[(x-.26,.255),(x+.26,.255),(x+.26,.862),(x,1.088),(x-.26,.862)],.02,.065,shadow)
            cord([(x-.286,-.101,.274),(x-.286,-.101,.857),(x,-.101,1.11),
                  (x+.286,-.101,.857),(x+.286,-.101,.274)],.045,trim)
            sigil(x,-.064,.704,.129)
        ivy(.142,-.127,1.249,4)


def pier():
    for z,w,h,m in [(.087,.553,.174,dark),(.212,.51,.077,trim),(.294,.425,.096,iron),
                    (.773,.372,.912,wall[2]),(1.193,.438,.063,bronze),(1.263,.512,.089,trim),
                    (1.343,.537,.083,dark),(1.408,.446,.064,brass)]:
        box((0,0,z),(w,w,h),m)
    for i in range(4):
        a=i*pi/2
        x,y=.195*sin(a),.195*cos(a)
        box((x,y,.76),(.066,.066,.699),brass,.013)
        ball('Boss',(x,y,.76),(.068,.068,.084),gold)
    fire(0,0,1.558,.226)

def pillar(broken):
    top=.803 if broken else 1.506
    for z,r,h,m in [(.069,.511,.139,dark),(.174,.488,.084,trim),(.252,.443,.088,bronze),
                     (.324,.409,.071,wall[1]),((top+.35)*.5,.36,top-.35,wall[2])]:
        plate('Drum',[(z-h/2,0,0,r,r),(z+h/2,0,0,r,r)],m,n=16)
    for i in range(14):
        a=i*tau/14
        x,y=.33*sin(a),-.33*cos(a)
        dz=rng.uniform(-.09,.121) if broken else 0
        plate('Flute',[(.296,x,y,.059,.059),(top+dz,x,y,.056,.056)],rng.choice(wall),n=8)
    if broken:
        for i in range(17):
            a=i*tau/17
            box((sin(a)*.217,cos(a)*.217,top),(.146,.16,rng.uniform(.081,.31)),rng.choice(wall))
        ivy(-.089,-.376,top+.03,3)
    else:
        for z,r,h,m in [(top,.428,.113,metal),(top+.099,.491,.087,trim),(top+.174,.516,.078,dark),
                         (top+.239,.474,.057,brass),(top+.278,.445,.051,wall[4])]:
            plate('Crown',[(z-h/2,0,0,r,r),(z+h/2,0,0,r,r)],m,n=14)
        for i in range(10):
            a=i*tau/10
            ball('Stud',(.421*sin(a),.421*cos(a),top),(.032,.032,.032),gold)
        ivy(.16,-.443,top+.212,3)
    for z,r in [(.122,.51),(.239,.439),(.358,.403)]:
        cord(oval(z,0,0,r,r,n=20),.018,brass,loop=True)


def portal(opened):
    arch=[(-.339,0),(.339,0)]+[(.339*cos(i*pi/20),.91+.339*sin(i*pi/20)) for i in range(21)]
    polygon('Passage',arch,.074,.107,core if opened else void)
    if not opened:
        for j in range(-3,4):
            box((j*.1,-.079,.61),(.035,.042,1.191),iron,.007)
        for z in [.228,.911]:
            box((0,-.106,z),(.721,.05,.063),bronze)
            for j in range(-3,4):
                ball('Stud',(j*.1,-.137,z),(.019,.023,.021),gold)
        sigil(0,-.138,.62,.151)
    for s in (-1,1):
        for j in range(5):
            box((s*.453,0,.095+j*.177),(.244,.299,.179),rng.choice(wall))
        for z in (.109,.812,.935):
            box((s*.453,0,z),(.31,.36,.089),trim)
        box((s*.46,-.167,.475),(.078,.074,.629),brass)
        fire(.489*s,-.242,.711,.116)
    for j in range(13):
        a,d=j*pi/13,(j+1)*pi/13
        k=j==6
        polygon('Voussoir',[(r*cos(t),.914+r*sin(t)) for r,t in
                [(.326,a),(.606 if k else .563,a),(.606 if k else .563,d),(.326,d)]],
                .151,.36 if k else .296,brass if k else rng.choice(wall),.012)
    cord([(.339*cos(j*pi/42),-.157,.914+.339*sin(j*pi/42)) for j in range(43)],.021,gold)
    box((0,-.013,.046),(1.201,.519,.093),dark)
    box((0,-.16,.077),(.809,.455,.058),trim)
    ivy(-.434,-.21,1.205,3)


def rubble():
    for i in range(28):
        size=.037+.154*(1-i/28)**3
        x=rng.uniform(-.25,.25)
        y=rng.uniform(-.122,.122)
        b.ops.mesh.primitive_ico_sphere_add(subdivisions=1,location=(x,y,.29*size))
        ob=b.context.object
        ob.scale=(size,size*.786,size*.704)
        ob.rotation_euler.z=rng.random()*pi
        finish(ob,'Rubble',rng.choice(wall+[trim,dark]),.025)


def succulent(dry=False):
    reed=material('Ochre',(.324,.167,.036))
    sage=material('Sage',(.063,.174,.081))
    bloom=material('Calendula',(.812,.232,.026))
    for j in range(3):
        cx,cy=(0,0) if not j else ((j-1.5)*.435,.027)
        for i in range(19):
            a=2.4*i
            r=(.32 if not j else .134)*(.349+rng.random()*.7)
            h=(.345 if not j else .168)*(.52+rng.random()*.6)
            rows=[]
            for k in range(6):
                t=k/5
                x=cx+r*sin(a)*t**1.46
                y=cy+r*cos(a)*t**1.46
                z=h*sin(t*1.83)
                w=(.018 if dry else .062)*sin(t*pi+.035)
                rows.append([(x+u*w*cos(a),y-u*w*sin(a),z+(.017 if u==0 else 0)) for u in (-1,0,1)])
            ob=mesh('Leaf',sum(rows,[]),[(k,k+1,k+4,k+3) for k in range(15) if k%3!=2],
                    reed if dry else rng.choice([sage,*leaves]))
            ob.modifiers.new('Leaf','SOLIDIFY').thickness=.012
        if not dry:
            for i in range(3):
                ball('Flower',(cx+.067*cos(i*2.1),cy+.066*sin(i*2.1),.388 if not j else .18),(.044,.042,.051),bloom)


def urn():
    clay=material('Terracotta',(.39,.105,.034),0,.61)
    plate('Vessel',[(z,0,0,r,r) for z,r in [(0,.142),(.062,.147),(.246,.234),(.371,.226),
          (.453,.124),(.533,.116),(.55,.155)]],clay,n=28)
    for z,r in [(.08,.16),(.355,.235),(.395,.208),(.547,.162)]:
        cord(oval(z,0,0,r,r),.016,brass,loop=True)
    ball('Opening',(0,0,.553),(.142,.142,.012),void)
    for s in (-1,1):
        ring(.216*s,0,.39,.092,.031,bronze)
    sigil(0,-.226,.237,.067)


ivory=material('Old bone',(.391,.289,.176),0,.78)
wax=material('Ivory wax',(.617,.446,.236),0,.81)
coal=material('Ember',(1,.176,.009),glow=5)


def remains(pile):
    for j in range(7 if pile else 2):
        x,y,z=rng.uniform(-.17,.17),rng.uniform(-.144,.117),.039+.014*j
        a=rng.uniform(-1,1)
        dx,dy=.183*cos(a),.183*sin(a)
        cord([(x-dx,y-dy,z,1.42),(x,y,z,.74),(x+dx,y+dy,z,1.42)],.024,ivory)
        for side in (-1,1):
            for k in (-1,1):
                ball('Joint',(x+dx*side,y+dy*side+.023*k,z),(.043,.033,.034),ivory)
    ball('Cranium',(0,0,.186),(.183,.161,.173),ivory)
    for i in (-1,1):
        ball('Orbit',(i*.074,-.139,.19),(.059,.034,.068),void,i*11)
        ball('Nostril',(i*.012,-.153,.134),(.013,.022,.034),void,-i*12)
    for j in range(-2,3):
        ball('Incisor',(j*.038,-.123,.084),(.024,.033,.044),ivory)


def candles():
    for x,y,h in [(-.077,.034,.181),(.054,.042,.261),(.019,-.069,.123)]:
        plate('Candle',[(0,x,y,.047,.047),(h,x,y,.042,.042)],wax,n=10)
        ball('Flame',(x,y,h+.05),(.025,.027,.054),coal)
    ball('Wax',(0,0,0),(.168,.129,.024),wax)


def brazier():
    for x in (-.178,.178):
        for y in (-.117,.117):
            cord([(x,y,0),(x*.4,y*.4,.315),(x,y,.45)],.031,iron)
    plate('Basin',[(.276,0,0,.092,.092),(.479,0,0,.236,.236)],metal,n=10)
    for z,r in [(.295,.115),(.465,.237)]:
        cord(oval(z,0,0,r,r,n=10),.026,brass,loop=True)
    for i in range(11):
        a=i*2.396
        x,y=.157*sin(a),.157*cos(a)
        ball('Coal',(x,y,.492),(.061,.062,.056),coal)
        plate('Flame',[(.491,x,y,.061,.06),(.62+rng.random()*.146,x*.76,y*.74,.002,.003)],coal,n=7)
    ball('Core',(0,0,.567),(.13,.12,.174),core)



def loose_block(x,y,z,w,d,h,mat,tilt=.2):
    ob=box((0,0,0),(w,d,h),mat,min(.021,h*.118))
    ob.location=(x,y,z)
    ob.rotation_euler=(rng.uniform(-tilt,tilt),rng.uniform(-tilt,tilt),rng.uniform(-.56,.56))


def scree(x,y,n,spread,scale):
    # Stone chips and coarse rock scatter taper off away from a collapse.
    for i in range(n):
        a=rng.random()*tau
        t=rng.random()**.7
        size=scale*(1.14-t)*rng.uniform(.35,1.09)
        u=x+cos(a)*t*spread
        v=y+sin(a)*t*spread*.535
        if i%4==0:
            loose_block(u,v,size*.27,size*1.8,size*1.34,size*.86,rng.choice(wall),.37)
        else:
            b.ops.mesh.primitive_ico_sphere_add(subdivisions=1,location=(u,v,.28*size))
            ob=b.context.object
            ob.scale=(size*1.37,size*.851,size*.721)
            ob.rotation_euler=(a,t,2*a)
            finish(ob,'Shale',rng.choice([*wall,dark,shadow]),.024)


def breach(tall):
    heights=[7,6,5,4,3,2,2,1,1] if tall else [3,3,2,1,1,1,2,1,2]
    step=2**1.5/9
    for row in range(max(heights)):
        for i,height in enumerate(heights):
            if row>=height:
                continue
            x=(i-4)*step
            z=.091+row*.18
            d=.41 if row==0 else .306
            mat=dark if not row else rng.choice(wall)
            if row+1==height and row:
                loose_block(x,.049,z-.026,step*.93,d,.163,mat,.231)
            else:
                box((x,.061+rng.uniform(-.013,.014),z),(step,.99*d,.179),mat)
            if row==0:
                box((x,.05,.025),(step,.525,.091),rng.choice(wall))
    for x in (-.96,-.161,.781):
        scree(x,-.106,17,.394,.154)
    if tall:
        box((-1.223,.051,1.262),(.399,.404,.102),trim)
        ivy(-1.174,-.159,1.29,5)
        ivy(-.671,-.149,.823,3)
    else:
        ivy(-1.036,-.142,.526,2)
        loose_block(.355,-.114,.232,.432,.281,.166,wall[2],.38)


def arcade(ruined):
    # The inner gallery has a high sill. Outside, light passes between the arches.
    for side in (-1,1):
        x=side*.983
        for i in range(6):
            w=.468 if i in (0,5) else .376
            box((x,.069,.101+.198*i),(w,.442,.201),rng.choice(wall))
            if not ruined:
                box((side*1.311,.086,.088+.175*i),(.231,.339,.176),rng.choice(wall))
        for z,w,h,m in [(.079,.591,.135,dark),(.193,.551,.079,trim),
                        (1.054,.462,.064,bronze),(1.181,.566,.119,trim)]:
            box((x,.067,z),(w,w,h),m)
        box((x,-.181,.634),(.096,.092,.724),dark)
    for j in range(17):
        if ruined and 5<=j<12:
            continue
        a,d=j*pi/17,(j+1)*pi/17
        radius=1.126 if j==8 else 1.047
        polygon('Arch stone',[(r*cos(t),1.237+r*sin(t)*.88) for r,t in
                [(.764,a),(radius,a),(radius,d),(.764,d)]],
                .261,.531 if j==8 else .42,trim if j==8 else rng.choice(wall),.018)
    if not ruined:
        cord([(.77*cos(i*pi/27),-.173,1.237+.68*sin(i*pi/27)) for i in range(28)],.031,bronze)
        for i in range(-2,3):
            box((i*.315,.09,.214),(.311,.322,.425),rng.choice(wall))
        box((0,.043,.434),(1.659,.458,.094),trim)
        for i in range(-3,4):
            x=i*.209
            h=.814+.616*(1-(x/.774)**2)**.5
            box((x,.057,.44+h/2),(.035,.047,h),iron,.006)
        box((0,.042,1.134),(1.628,.068,.048),bronze)
        ivy(-.61,-.236,1.957,5)
        ivy(.947,-.274,1.21,4)
    else:
        for i in range(3):
            loose_block((i-1)*.387,0,.179,.43,.373,.258,rng.choice(wall),.64)
        ivy(-.74,-.201,1.889,4)
    scree(.586,-.188,23,.474,.203)


def stump():
    for i,(w,h,z) in enumerate([(.612,.132,.064),(.531,.09,.174),(.46,.176,.297),(.421,.187,.47)]):
        box((0,0,z),(w,w,h),dark if not i else rng.choice(wall))
    loose_block(-.066,.038,.596,.302,.387,.161,wall[1],.32)
    scree(.167,-.17,23,.441,.149)
    ivy(-.081,-.242,.54,3)


def bank():
    scree(-.391,.128,35,.74,.371)
    scree(.711,.01,26,.597,.266)
    loose_block(-.328,-.019,.26,.702,.398,.342,wall[2],.455)
    loose_block(.111,.114,.354,.57,.48,.197,wall[1],.52)
    if not crypt:
        ivy(-.287,-.232,.43,4)


def debris():
    for i in range(4):
        x=-.953+.607*i
        scree(x,-.189,15,.331,.043+.056*rng.random())
    if not crypt:
        for j in range(7):
            x=rng.uniform(-1.13,1.13)
            for k in range(10):
                a=rng.random()*tau
                cord([(x,-.227,.008),(x+.046*cos(a),-.241,.067),
                      (x+.117*cos(a),-.297+.031*sin(a),rng.uniform(.061,.177),.039)],
                     .017,rng.choice(leaves))


def foundation():
    for i in range(7):
        x=(i-3)*2**1.5/7
        box((x,-.018,-.122),(.407,.195,.242),rng.choice([dark,wall[0],wall[1]]))
        box((x,-.022,.008),(.407,.238,.067),rng.choice(wall),.013)
        if i in (2,5):
            box((x,-.087,-.156),(.228,.252,.27),dark)
    # A partly buried footing joins the platform to the terrain.
    for j in range(4):
        x=rng.uniform(-1.062,1.066)
        loose_block(x,-.174,-.218,.28,.244,.15,wall[0],.292)


def terrace():
    for row in range(7):
        # Chipped treads, broken off on the buried side.
        for col in range(-2,3):
            if row+col<0 or (row==6 and col>0):
                continue
            h=.098*(row+1)
            x=.374*col
            y=-.808+.247*row
            box((x,y,h/2),(.372,.248,h),rng.choice(wall))
            box((x,y-.014,h),(.372,.269,.044),rng.choice([trim,*wall]))
    for side in (-1,1):
        for i in range(4 if side==1 else 7):
            h=.209+.097*i
            box((side*1.042,i*.247-.808,h/2),(.22,.246,h),dark)
            box((side*1.042,i*.247-.808,h),(.256,.251,.077),wall[4])
    scree(-.62,-.77,32,.43,.159)
    scree(.66,.62,28,.396,.271)
    ivy(-1.046,-.366,.415,3)


def plinth():
    for z,w,h,m in [(.081,1.11,.152,dark),(.19,1.006,.092,trim),
                    (.337,.855,.212,wall[2]),(.469,.951,.072,bronze),(.55,1.04,.094,wall[3])]:
        box((0,0,z),(w,w,h),m)
    scree(.44,-.331,26,.5,.167)


def sentinel():
    plinth()
    # Sandstone guardian of the sun with a chipped halo and folded mantle.
    plate('Mantle',[(.59,0,0,.421,.342),(1.142,0,0,.304,.216),
                    (1.5,0,0,.411,.277),(1.628,0,0,.21,.198)],wall[1],n=10)
    for i in range(-3,4):
        a=.44*i
        cord([(.398*sin(a),-.319*cos(a),.62),(.3*sin(a),-.207*cos(a),1.17),
              (.411*sin(a),-.277*cos(a),1.48,.16)],.037,wall[3])
    for s in (-1,1):
        ball('Pauldron',(s*.356,0,1.488),(.171,.249,.19),wall[4])
        cord([(s*.376,-.147,1.445),(s*.347,-.231,1.167),(s*.042,-.35,1.27)],.107,wall[2])
        ball('Hand',(s*.066,-.35,1.285),(.076,.102,.086),trim)
    plate('Hood',[(1.566,0,0,.299,.249),(1.921,0,-.037,.225,.22),(2.07,0,.012,.104,.09)],wall[3],n=9)
    ball('Recess',(0,-.207,1.81),(.173,.059,.19),dark)
    polygon('Mask',[(-.131,1.913),(.131,1.913),(.059,1.725),(0,1.67),(-.059,1.725)],-.251,.039,bronze)
    sigil(0,-.302,1.51,.109)
    for i in range(12):
        if i in (2,3,9):
            continue
        a=i*pi/12
        polygon('Nimbus',[(r*cos(t),1.693+r*sin(t)) for r,t in
                [(.414,a),(.522,a),(.522,a+.254),(.414,a+.254)]],.22,.122,trim)
    ivy(-.303,-.51,.565,4)


def chain(a,bend,end):
    for i in range(21):
        t=i/20
        x,y,z=Vector(a).lerp(Vector(end),t)
        z-=bend*4*t*(1-t)
        slope=(end[2]-a[2]-4*bend*(1-2*t))/(end[0]-a[0])
        pts=[]
        for j in range(12):
            u=.081*cos(tau*j/12)
            v=.042*sin(tau*j/12)
            pts.append((x+u,y+(v if i%2 else 0),z+u*slope+(0 if i%2 else v)))
        cord(pts,.014,iron if i%2 else bronze,loop=True)


def crypt_shrine():
    plinth()
    for s in (-1,1):
        box((s*.386,0,1.114),(.169,.551,1.052),wall[1])
        box((s*.386,0,1.602),(.219,.613,.104),trim)
    polygon('Stele',[(-.5,1.54),(.5,1.54),(0,2.175)],.269,.585,wall[3])
    box((0,.176,1.114),(.65,.164,1.065),shadow)
    for s in (-1,1):
        cord([(s*.565,-.033,1.537),(0,-.033,2.22)],.083,trim)
    ring(0,-.339,1.783,.101,.023,bronze)
    ball('Seal',(0,-.361,1.783),(.051,.041,.074),ember)
    fire(0,-.108,.813,.171)
    chain((-.461,-.36,1.561),.223,(.465,-.36,1.51))


def tomb():
    for z,w,d,h,m in [(.084,2.076,1.061,.145,dark),(.188,1.99,.979,.072,trim),
                      (.39,1.921,.874,.345,wall[1]),(.564,2,.944,.064,bronze),
                      (.628,2.066,1.034,.085,wall[4]),(.721,1.931,.902,.126,wall[2])]:
        box((0,0,z),(w,d,h),m)
    for x in (-.796,-.507,.507,.796):
        box((x,-.451,.382),(.093,.091,.311),trim)
    for x in (-.648,.648):
        box((x,0,.792),(.076,.911,.043),bronze)
    box((0,0,.789),(.95,.103,.045),trim)
    box((-.202,0,.793),(.115,.634,.044),trim)
    chain((-.891,-.53,.572),.287,(.891,-.53,.572))
    remains_at(.75,-.604)
    scree(-.583,-.566,18,.43,.12)


def remains_at(x,y):
    old=set(root.children)
    remains(True)
    for ob in set(root.children)-old:
        ob.location+=Vector((x,y,0))


def crags():
    for i in range(17):
        a=i*2.4
        r=.281+.709*i/17
        x,y=cos(a)*r,sin(a)*r*.7
        h=(1.34 if crypt else .68)*(1.16-r)*rng.uniform(.62,1.35)
        w=rng.uniform(.155,.365)
        plate('Outcrop',[(.007,x,y,w,w*.88),(.63*h,x+.07,y,w*.75,w*.56),
              (h,x+.101,y,w*(.031 if crypt else .596),w*.338)],rng.choice([dark,*wall]),n=5)
    scree(-.62,-.373,34,.583,.189)
    if not crypt:
        for j in range(3):
            x=.63*j-.29
            for i in range(18):
                a=i*2.4
                height=rng.uniform(.241,.612)
                cord([(x,-.46,0),(x+.112*sin(a),-.46+.109*cos(a),.213,.82),
                      (x+.31*sin(a),-.46+.353*cos(a),height,.013)],.045,rng.choice(leaves))


def fallen():
    for i in range(5):
        x=(i-2)*.419
        r=.419 if i==2 else .353
        b.ops.mesh.primitive_cylinder_add(vertices=14,radius=r,depth=.411,location=(x,.042,.257),
                                          rotation=(0,pi/2,.09 if i==0 else 0))
        finish(b.context.object,'Drum',rng.choice(wall),.023)
    for i in range(3):
        cord([(.152+.06*i,.042+.362*cos(t),.257+.362*sin(t)) for t in [j*tau/24 for j in range(24)]],
             .016,bronze,loop=True)
    scree(-.876,-.276,29,.531,.263)
    ivy(.414,-.292,.424,3)


def barrier():
    for s in (-1,1):
        x=1.023*s
        for z,w,h,m in [(.11,.471,.216,dark),(.247,.418,.083,trim),(.654,.278,.813,wall[2]),
                        (1.028,.374,.131,bronze),(1.161,.432,.141,trim)]:
            box((x,0,z),(w,w,h),m)
        fire(x,0,1.326,.178)
    chain((-1,-.223,1.065),.617,(1,-.223,1.065))
    remains_at(-.723,-.348)
    scree(.794,-.217,21,.419,.163)


scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.max_bounces=3
scene.cycles.use_denoising=True
scene.render.film_transparent=True
scene.render.resolution_percentage=100
scene.render.resolution_x=scene.render.resolution_y=640
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
light((-2.8,-2,4.8),435,(.57,.76,1) if crypt else (1,.81,.56),3)
light((3,-1,2.9),183,(.43,.63,1) if crypt else (.64,.79,1),3)
light((-1,3,4),553,(.44,.74,1) if crypt else (1,.69,.34),2.5)
b.ops.object.camera_add()
cam=scene.camera=b.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=3.2
cam.rotation_euler=(pi/3,0,0)
cam.location=(0,-8.66,5+.6/cos(pi/6))
builders=[lambda:rampart(0),lambda:rampart(1),lambda:rampart(2),pier,
          lambda:pillar(False),lambda:pillar(True),lambda:portal(False),lambda:portal(True)]
if crypt:
    builders.extend([lambda:remains(True),lambda:remains(False),brazier,candles])
else:
    builders.extend([rubble,succulent,urn,lambda:succulent(True)])
builders.extend([lambda:breach(False),lambda:breach(True),lambda:arcade(False),stump,
                 lambda:arcade(True),bank,debris,foundation])
builders.extend([tomb,crypt_shrine,crags,barrier] if crypt else [terrace,sentinel,crags,fallen])
for i,build in enumerate(builders):
    if len(args)>2 and str(i) not in args[2:]:
        continue
    for ob in list(root.children):
        b.data.objects.remove(ob,do_unlink=True)
    root.rotation_euler.z=-pi/4 if i<4 or i>=12 else 0
    rng.seed(534+i)
    build()
    scene.render.filepath=str(out/f'{zone}-{i}.png')
    b.ops.render.render(write_still=True)
