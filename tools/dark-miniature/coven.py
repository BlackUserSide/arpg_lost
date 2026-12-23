"""Specialist equipment for the Barrow skeletons."""
from math import sin, cos, pi, tau, radians
import bpy as b
from miniature import (group, material, iron, brass, bronze, gold, hide, mesh, ball, loft,
                       oval, plate, cord, polygon, ring)

moss=material('Verdigris linen',(.012,.153,.089),0,.78)
peat=material('Ochre canvas',(.277,.105,.025),0,.76)
violet=material('Nightshade',(.162,.027,.276),0,.7)
wine=material('Blood velvet',(.27,.006,.016),0,.715)
ink=material('Black damask',(.021,.012,.036),0,.62)
soul=material('Soul fire',(.025,.71,.59),glow=3)
spark=material('White fire',(.384,1,.88),glow=6)
fabric=dict(bone_thrower=moss,gravedigger=peat,cultist=violet,necromancer=wine)
studio={
    'bone_thrower':dict(hero_height=3.94,center=2,scale=5.0,offset=.043,flank_x=.09),
    'gravedigger':dict(hero_height=4.12,center=2.07,scale=5.12,offset=.213,flank_x=.324),
    'cultist':dict(hero_height=4.68,center=2.33,scale=5.57,offset=0,flank_x=.048),
    'necromancer':dict(hero_height=4.73,center=2.39,scale=5.76,offset=.206,flank_x=.22,crop=192,foot=136),
}


def face(role,skull):
    angles={'bone_thrower':(3,-10,19),'gravedigger':(8,5,2),
            'cultist':(4,-4,5),'necromancer':(-3,0,5)}
    skull.rotation_euler=tuple(map(radians,angles[role]))


def pose(role,s):
    if role=='bone_thrower':
        if s<0:
            return (-1.193,.054,2.61),(-1.284,-.374,3.178),(0,17,0),False
        return (.928,-.399,1.985),(1.122,-.982,2.15),(-8,0,24),True
    if role=='gravedigger':
        return (s*.873,-.236,1.784),(.451*s,-.937,1.735-.231*s),(0,-27,0),False
    if role=='necromancer' and s<0:
        return (-1.13,-.118,1.94),(-1.438,-.789,2.069),(0,78,0),False
    return (s*.972,-.098,1.82),(s*1.284,-.66,2.11),(-19,175,s*23),True


def seq(lo,hi,n):
    return [lo+(hi-lo)*i/n for i in range(n+1)]


def cloth(label,rows,m,thickness=.034):
    n=len(rows[0])
    faces=[(i,i+1,i+n+1,i+n) for i in range((len(rows)-1)*n) if (i+1)%n]
    obj=mesh(label,sum(rows,[]),faces,m)
    for f in obj.data.polygons:
        f.use_smooth=True
    obj.modifiers.new('Lining','SOLIDIFY').thickness=thickness


def cape(m,length,spread,drift=0):
    group('Travelling cloak')
    rows=[]
    for t in seq(0,1,22):
        row=[]
        for a in seq(-1,1,96):
            w=.757+spread*t**1.4
            y=.131+.353*t+.475*cos(1.57*a)+.33*t*t+.093*cos(16*a)*t
            z=2.424-t*length+(.146*cos(13*a)-.16*abs(sin(24*a))**8+.22*a*a)*t**5
            row.append((a*w+drift*t*t,y,z))
        rows.append(row)
    cloth('Windblown folds',rows,m)
    for j in (0,-1):
        cord([r[j] for r in rows],.026,bronze)
    cord(rows[-2],.013,brass)
    if m==wine:
        for s in (-1,1):
            for half in (-1,1):
                line=[]
                for k in range(8):
                    x,y,z=rows[10+half*k][48+s*(14-2*k)]
                    line.append((x,y+.017,z))
                cord(line,.032,brass)
        for i in (7,12):
            cord([(x,y+.019,z) for x,y,z in rows[i][40:57]],.019,brass)


def scarf(m):
    group('Mantle')
    for i in range(3):
        z=2.172+i*.106
        w=.867-i*.082
        plate('Fold',[(z,0,.029,w,.551),(z+.128,0,.026,w-.036,.577),
                      (z+.2,0,.026,w-.123,.506)],m,.047,dip=.236-.06*i,n=32)
        if not i:
            cord(oval(z,0,.029,w,.551,n=32,dip=.236),.021,brass,loop=True)


def jewel(x,y,z,r,m):
    ball('Clasp',(x,y,z),(r,.06,r),bronze)
    ring(x,y-.054,z,r*.862,r*.119,gold)
    ball('Stone',(x,y-.065,z),(r*.62,.051,r*.62),m)


def missile(pos,rot,bone,ivory):
    group('Throwing bone',pos,rot)
    plate('Shaft',[(-.525,0,0,.116,.094),(-.336,0,0,.076,.071),(.16,.032,0,.062,.066),
                   (.391,.019,0,.083,.077),(.496,0,0,.119,.091)],bone,n=12)
    for s in (-1,1):
        for k in (-1,1):
            ball('Condyle',(k*.067,0,s*.518),(.096,.109,.111),ivory,k*s*22)
        cord(oval(s*.268,.016,0,.086,.08),.022,bronze,loop=True)


def slinger(bone,ivory):
    cape(moss,1.91,.405,.324)
    scarf(moss)
    jewel(.456,-.469,2.268,.159,moss)
    group('Baldric')
    path=[(.535,-.281,2.389),(.335,-.53,2.118),(.024,-.506,1.901),
          (-.325,-.409,1.648),(-.517,-.221,1.512)]
    cloth('Sling', [[(x+d,y,z-d) for d in (-.078,.078)] for x,y,z in path],hide,.055)
    for x,y,z in path[1:-1]:
        ball('Rivet',(x,y-.056,z),(.039,.027,.039),brass)
    group('Satchel',(.547,.746,2.045),(-9,33,0))
    plate('Pouch',[(-.76,0,0,.195,.176),(-.606,0,0,.261,.207),(.413,0,0,.333,.243)],hide)
    for z,w,d in [(-.615,.263,.215),(.276,.329,.243),(.403,.342,.248)]:
        cord(oval(z,0,0,w,d),.03,brass,loop=True)
    for i in range(-1,2):
        missile((.966+.184*i,.864,2.747-.131*i),(0,35+13*i,0),bone,ivory)
    missile((-1.284,-.462,3.106),(0,-73,3),bone,ivory)
    group('Torn pennant',(-.449,-.198,2.324),(0,19,0))
    polygon('Trailing scarf',[(-.113,0),(.085,.04),(.058,-.65),(-.086,-1.067),
            (-.105,-.859),(-.198,-.949),(-.097,-.481)],0,.048,moss)
    for i in range(3):
        ball('Trophy',(-.032,-.057,-.173-.124*i),(.048,.052,.064),ivory)


def equip(role,skull,bone,ivory,steel,rust):
    if role=='bone_thrower':
        slinger(bone,ivory)
    elif role=='gravedigger':
        sexton(skull,steel,rust)
    else:
        caster(role,skull,bone,ivory,rust)


def sexton(skull,steel,rust):
    cape(peat,2.074,.39,-.15)
    scarf(peat)
    group('Sackcloth hood',owner=skull)
    loops=[]
    for y,w,h,peak in [(-.564,.704,.76,-.334),(-.457,.797,.819,-.13),
                       (-.036,.851,.904,.052),(.463,.784,.877,.057),
                       (.813,.458,.648,-.028),(.963,.127,.236,-.353),(1,.009,.015,-.39)]:
        loops.append([(w*sin(a),y-.236*max(0,cos(a))**4*min(1,w/.61),
                      .02+h*cos(a)+peak*(max(0,cos(a))**4 if w>.35 else 1))
                      for a in seq(0,tau,56)[:-1]])
    hood=loft('Cowl',loops,peat,0,False)
    for f in hood.data.polygons:
        f.use_smooth=True
    hood.modifiers.new('Lining','SOLIDIFY').thickness=.052
    cord(loops[0],.063,hide,loop=True)
    cord(loops[1],.024,brass,loop=True)
    cord([r[0] for r in loops],.04,hide)
    for i in range(0,56,2):
        cord([loops[0][i],loops[1][i+1]],.012,bronze)
    group('Cemetery keys')
    jewel(-.485,-.451,2.268,.164,iron)
    for i in range(2):
        x=-.546+.117*i
        z=2.109-.067*i
        ring(x,-.513,z,.054,.019,gold)
        cord([(x,-.512,z-.044),(x,-.512,z-.262),(x+.06,-.512,z-.262)],.022,brass)
    group('Apron')
    rows=[]
    for t in seq(0,1,15):
        rows.append([((.338+t*.25)*a,-.5-.24*t+.099*a*a+.023*sin(8*a)*t,
                      1.379-t*(.869-.197*a*a+.071*sin(7*a))) for a in seq(-1,1,24)])
    cloth('Waxed leather',rows,hide)
    cord(rows[-2],.017,bronze)
    for j in (1,-2):
        for i in range(0,14,2):
            cord([rows[i][j],rows[i+1][j]],.014,brass)
    group('Grave light',(.751,-.422,1.064))
    amber=material('Amber glass',(1,.207,.009),glow=3)
    ring(0,0,.348,.111,.027,brass)
    cord([(.005,0,.427),(-.174,.108,.495),(-.271,.223,.437)],.032,bronze)
    plate('Glass',[(-.219,0,0,.153,.159),(.166,0,0,.189,.19)],amber,n=8)
    for z,w in [(-.241,.188),(.172,.211)]:
        plate('Rim',[(z-.041,0,0,w,w),(z+.049,0,0,w,w)],iron,n=8)
        cord(oval(z,0,0,w,w,n=8),.017,brass,loop=True)
    for a in seq(0,tau,8)[:-1]:
        cord([(.166*sin(a),.166*cos(a),-.222),(.2*sin(a),.2*cos(a),.188)],.019,bronze)
    plate('Chimney',[(.192,0,0,.194,.194),(.296,0,0,.081,.08)],bronze,n=8)
    for s in (-1,1):
        group('Shoulder pad',(.689*s,0,2.322),(0,-25*s,0))
        plate('Boiled leather',[(-.129,0,0,.324,.345),(.075,0,0,.31,.326),
                               (.211,0,0,.188,.231),(.246,0,0,.09,.099)],hide,n=14)
        cord(oval(-.12,0,0,.326,.346,n=14),.025,brass,loop=True)
        for i in range(4):
            a=.43*i
            ball('Stud',(s*.323*sin(a),-.341*cos(a),-.029),(.038,.038,.038),brass)
    group('Grave axe',(-.035,-1.001,1.667),(0,-63,0)).scale.z=1.136
    plate('Haft',[(-1.215,0,0,.084,.078),(1.563,0,0,.076,.072)],hide)
    for z in (-1.182,-1.087,-.782,-.259,.225,.785,.866,1.447):
        cord(oval(z,0,0,.092,.084),.024,brass,loop=True)
    plate('Socket',[(.908,0,0,.147,.148),(1.377,0,0,.143,.142)],iron,n=10)
    polygon('Adze',[(-.118,.949),(-.331,.836),(-.604,.556),(-.691,1.354),
                    (-.36,1.231),(-.102,1.339),(.283,1.241),(.552,1.366),
                    (.476,1.061),(.248,1.061)],.11,.22,rust,.034)
    polygon('Honed lip',[(-.571,.616),(-.459,.788),(-.528,1.29),(-.69,1.366),
                        (-.689,1.064),(-.611,1.018),(-.69,1.002),(-.672,.813)],.123,.246,steel,.014)
    for side in (-1,1):
        for x in (-.319,0,.294):
            ball('Pin',(x,side*.121,1.141),(.059,.052,.059),brass)
        cord([(-.439,side*.12,.948),(-.346,side*.122,1.14),(-.161,side*.122,1.143)],.019,brass)
    plate('Ferrule',[(-1.298,0,0,.09,.094),(-1.189,0,0,.133,.131)],iron,n=8)
    plate('Point',[(1.391,0,0,.126,.127),(1.696,0,0,.006,.008)],steel,n=8)


def sleeve(role):
    m=fabric[role]
    plate('Bell sleeve',[(-.726,0,0,.331,.313),(-.492,0,0,.267,.263),
                         (-.19,0,0,.285,.272),(.134,0,0,.286,.259)],m,n=20,dip=.086)
    for z,r in [(-.711,.329),(-.62,.313)]:
        cord(oval(z,0,0,r,r-.015,dip=.086),.022,brass,loop=True)


def seal(pos,r,gem):
    # A broken diamond around a single watchful eye.
    obj=group('Watchful eye',pos)
    obj.scale=(r,r,r)
    polygon('Lozenge',[(0,-1.42),(.806,0),(0,1.33),(-.806,0)],0,.17,brass,.042)
    polygon('Onyx',[(0,-1.16),(.655,0),(0,1.05),(-.655,0)],-.151,.074,ink,.042)
    for s in (-1,1):
        cord([(x,-.256,s*.299*cos(2.63*x)) for x in seq(-.6,.6,16)],.057,gold)
    ball('Iris',(0,-.26,0),(.136,.114,.253),gem)
    return obj


def robes(m,boss):
    group('Vestment')
    plate('Bodice',[(1.473,0,0,.522,.382),(1.93,0,0,.618,.426),(2.36,0,0,.718,.467)],
          ink if boss else m)
    rows=[]
    for t in seq(0,1,24):
        row=[]
        for a in seq(0,tau,96):
            w=.488+.506*t**1.34+.063*t*cos(12*a)
            d=.337+.5*t**1.12+.054*t*cos(12*a)
            z=1.438-t*(1.249+.041*cos(12*a)-.11*cos(2*a+.5))
            row.append((w*sin(a),-d*cos(a),z))
        rows.append(row)
    cloth('Pleated robe',rows,ink if boss else m,.042)
    for i in (-2,-4):
        cord(rows[i],.023 if i==-2 else .011,brass)
    trim=[]
    for t in seq(0,1,18):
        trim.append([((.186+.112*t)*a,-.45-.518*t+.056*a*a,
                     1.383-t*(1.176-.182*abs(a))) for a in seq(-1,1,12)])
    cloth('Stole',trim,m if boss else ink,.043)
    for k in (0,-1):
        cord([row[k] for row in trim],.029,brass)
    cord(trim[-1],.022,gold)
    cord([(.175,-.896,.511),(0,-.854,.662),(-.175,-.896,.511)],.016,brass)
    for i in range(-3,4):
        x=i*.064
        cord([(x,-.948,.244+abs(x)*.591),(x,-.972,.138+abs(x)*.714)],.018,bronze)
    seal((0,-.746,.892),.167,soul)
    scarf(m)
    group('Chain of office')
    for j in range(2):
        cord([(.704*sin(a),-.599*cos(a),2.325-(.538+.128*j)*cos(a)**2)
              for a in seq(-1.26,1.26,36)],.022,brass)
    for a in seq(-1.2,1.2,19):
        ball('Bead',(.704*sin(a),-.599*cos(a),2.325-.667*cos(a)**2),(.047,.047,.054),gold)
    seal((0,-.612,2.023),.228,soul)


def mitre(skull):
    group('Mitre',owner=skull)
    rows=[(.19,0,.04,.767,.749),(.382,0,.046,.798,.752),
          (.622,0,.094,.697,.689),(.963,0,.134,.477,.501),
          (1.346,0,.235,.132,.166),(1.508,0,.284,.019,.029)]
    plate('Mitre',rows,violet,.041,n=32)
    plate('Circlet',[(.171,0,.039,.788,.774),(.393,0,.047,.814,.777)],ink,dip=.039,n=32)
    for z in (.177,.398):
        cord(oval(z,0,.039,.807,.781,n=32,dip=.039),.032,brass,loop=True)
    for a in seq(0,tau,8)[:-1]:
        cord([(w*sin(a),y-d*cos(a),z) for z,_,y,w,d in rows[1:]],.029,brass)
        ball('Stud',(.814*sin(a),.041-.789*cos(a),.281),(.045,.049,.048),gold)
    ball('Finial',(0,.284,1.49),(.077,.077,.079),gold)
    for s in (-1,1):
        polygon('Infula',[(s*x,z) for x,z in [(.627,.256),(.804,.267),
                (.872,-.738),(.681,-.552)]],.064,.152,ink)
        cord([(s*.803,-.092,.198),(s*.865,-.098,-.699),(s*.682,-.098,-.552)],.023,brass)
        ring(s*.775,-.085,-.659,.068,.019,gold)
    seal((0,-.756,.372),.226,soul).parent=skull


def wisp(s,boss):
    flame=group('Summoning flame',(s*1.427,-.924,2.571))
    for j in range(3):
        angle=j*tau/3
        pts=[]
        for t in seq(0,1,17):
            a=angle+t*4
            r=.244*sin(pi*t)**.71
            pts.append((r*cos(a)+.116*t*t,r*sin(a),-.227+.618*t,.031+sin(pi*t)**.63))
        cord(pts,.021,soul)
    plate('Soul shard',[(-.19,0,0,.006,.006),(-.021,0,0,.114,.104),
                       (.082,.023,0,.09,.082),(.271,.091,0,.005,.005)],spark,n=6)
    for i in range(5):
        x=.292*sin(4*i)
        z=.343+.213*cos(i*1.4)
        ball('Ghost ash',(x,.083*cos(i),z),(.022,.023,.046),soul,i*27)
    if boss:
        ring(.019,.161,.041,.346,.024,gold)
    light=b.data.lights.new('Spectral light','POINT')
    light.energy=7
    light.color=(.09,1,.74)
    light.shadow_soft_size=.32
    lamp=b.data.objects.new('Reflected fire',light)
    b.context.scene.collection.objects.link(lamp)
    lamp.parent=flame
    lamp.location=(0,-.1,-.12)


def caster(role,skull,bone,ivory,rust):
    boss=role=='necromancer'
    m=fabric[role]
    cape(m,2.172,.868 if boss else .453,.081)
    robes(m,boss)
    wisp(1,boss)
    if boss:
        sovereign(skull,bone,ivory,rust)
    else:
        wisp(-1,False)
        for s in (-1,1):
            group('Epaulette',(s*.707,0,2.312),(0,-32*s,0))
            plate('Epaulette',[(-.061,0,0,.334,.351),(.126,0,0,.297,.312),
                               (.217,0,0,.184,.178)],ink,n=16)
            cord(oval(-.064,0,0,.339,.358,n=16),.024,brass,loop=True)
            jewel(0,-.31,.026,.078,soul)
        mitre(skull)


def crown(skull,bone,ivory):
    group('Blood crown',owner=skull)
    plate('Velvet',[(.222,0,.046,.773,.757),(.506,0,.049,.819,.777),
                    (.785,0,.058,.766,.743),(.993,0,.08,.529,.481),
                    (1.111,0,.094,.186,.164)],wine,.034,n=32)
    plate('Diadem',[(.18,0,.04,.773,.757),(.409,0,.043,.84,.789)],iron,dip=.067,n=32)
    for z,w in [(.18,.779),(.42,.845)]:
        cord(oval(z,0,.04,w,w-.031,dip=.067,n=32),.041,gold,loop=True)
    for a in seq(0,tau,12)[:-1]:
        cord([(w*sin(a),y-d*cos(a),z) for z,y,w,d in
              [(.422,.046,.829,.789),(.788,.062,.782,.754),
               (1,.08,.551,.493),(1.117,.094,.188,.169)]],.024,brass)
        ball('Boss',(.813*sin(a),.04-.775*cos(a),.278-.067*max(0,cos(a))**4),(.059,.057,.058),gold)
    plate('Spire',[(1.063,0,.091,.259,.24),(1.156,0,.091,.196,.194),
                   (1.538,0,.093,.006,.006)],brass,n=8)
    cord(oval(1.12,0,.091,.216,.211),.032,gold,loop=True)
    for i in range(8):
        a=i*tau/8
        group('Ivory tine',(.738*sin(a),.04-.709*cos(a),.377),(0,0,i*45),skull)
        h=1.146 if i%2==0 else .786
        rows=[(0,0,0,.145,.149),(.213,0,-.123,.154,.14),(.49,0,-.231,.102,.111),
              (.776,0,-.274,.061,.061),(1,0,-.219,.005,.005)]
        plate('Tine',[(z*h,x,y,w,d) for z,x,y,w,d in rows],ivory if i%2 else bone,.016,n=10)
        for z,y,w in [(.099,-.057,.159),(.247,-.137,.153)]:
            cord(oval(z*h,0,y,w,w),.028,gold,loop=True)
    seal((0,-.855,.479),.328,soul).parent=skull


def reliquary(skull,bone,ivory,rust):
    staff=group('Soul staff',(-1.511,-.846,2.052),(0,-12,0))
    plate('Obsidian',[(-2.083,0,0,.047,.048),(-1.811,0,0,.096,.094),
                      (-.421,0,0,.095,.095),(-.39,0,0,.059,.059),(.379,0,0,.059,.059),
                      (.432,0,0,.099,.099),(1.197,0,0,.089,.094),(1.461,0,0,.153,.156)],iron,n=10)
    plate('Grip',[(-.388,0,0,.064,.064),(.439,0,0,.064,.064)],hide,n=12)
    for j in range(6):
        a=tau*j/6
        cord([(.094*cos(a+3*z),.094*sin(a+3*z),z) for z in seq(-1.704,-.446,35)],.011,brass)
    for z in (-1.802,-1.711,-.461,-.391,.394,.477,1.127,1.222):
        cord(oval(z,0,0,.116,.112),.026,gold,loop=True)
    for s in (-1,1):
        outline=[(.033,1.226),(.258,1.301),(.531,1.641),(.617,2.094),(.446,2.51),
                 (.443,2.043),(.342,1.813),(.131,1.649),(.015,1.639)]
        polygon('Crook',[(s*x,z) for x,z in outline],.098,.196,rust,.031)
        for y in (-.105,.105):
            cord([(s*x,y,z) for x,z in outline],.021,gold,loop=True)
            for x,z in [(.265,1.531),(.479,1.826),(.529,2.082)]:
                ball('Stud',(s*x,y,z),(.044,.039,.046),brass)
        cord([(s*.409,0,1.576),(s*.462,0,1.247),(s*.461,0,.942,.13)],.113,wine)
        ring(s*.427,-.046,1.489,.098,.021,brass)
    ring(0,.065,2.01,.401,.038,brass)
    ring(0,.065,2.01,.335,.016,soul)
    # Link the geometry, keeping the staff independent from the head transform.
    token=group('Bound soul',(0,-.071,1.985),(-8,0,5),staff)
    token.scale=(.407,.407,.407)
    for part in skull.children:
        if part.type not in ('MESH','CURVE'):
            continue
        ob=part.copy()
        b.context.scene.collection.objects.link(ob)
        ob.parent=token
    seal((0,-.148,1.421),.196,soul).parent=staff
    group('Phylactery',(0,0,2.507),owner=staff)
    plate('Shard',[(-.216,0,0,.005,.005),(.014,0,0,.119,.117),(.209,0,0,.005,.005)],soul,n=6)


def sovereign(skull,bone,ivory,rust):
    reliquary(skull,bone,ivory,rust)
    crown(skull,bone,ivory)
    for s in (-1,1):
        group('High collar',(s*.583,.381,2.368),(0,s*19,0))
        polygon('Wing',[(s*x,z) for x,z in [(-.441,-.2),(.16,-.304),(.516,.861),
                (.08,.599),(-.391,.524)]],.153,.295,wine,.04)
        cord([(s*x,-.141,z) for x,z in [(-.418,.522),(.08,.599),(.516,.861),(.156,-.268)]],.047,brass)
        group('Royal armour',(s*.746,0,2.377),(0,-29*s,0))
        for i in range(3):
            z=-.362+.157*i
            w=.401+.034*i
            plate('Lame',[(z,0,0,w,w),(z+.144,0,0,w-.025,w-.019),
                           (z+.307,0,0,w*.489,w*.465)],rust,dip=.104,n=14)
            cord(oval(z,0,0,w,w,dip=.104,n=14),.032,gold,loop=True)
        for j in range(3):
            x=s*(.077+j*.143)
            z=.238-.078*j
            plate('Thorn',[(z-.067,x,0,.112,.11),(z+.062,x+s*.053,0,.082,.081),
                           (z+.318,x+s*.193,0,.005,.005)],ivory,n=8)
            cord(oval(z,x+s*.031,0,.107,.107),.022,brass,loop=True)
        jewel(s*.061,-.417,.012,.111,soul)
