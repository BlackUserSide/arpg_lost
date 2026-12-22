"""Heavy equipment for the Barrow skeleton. All transforms are local to each piece."""
from math import cos, sin, tau, pi

from miniature import (group, material, iron, brass, bronze, hide, mesh, ball, loft,
                       oval, plate, cord, polygon, ring)

indigo = material('Storm linen', (.013, .044, .103), .06, .68)
enamel = material('Oxidized blue steel', (.032, .083, .146), .74, .37)
trim = material('Beaten brass', (.64, .328, .095), .78, .34)
black = material('Charred oak', (.013, .009, .012), .15, .63)
wood = material('Ash haft', (.134, .049, .02), .18, .46)


def stud(p, r=.034, mat=trim):
    ball('Rivet', p, (r,r,r), mat)


def helm(steel):
    group('Bastion helm', (0,-.119,3.181), (1,3,8))
    plate('Fluted dome', [(.208,0,.018,.761,.731),(.463,0,.036,.749,.706),
                          (.614,0,.058,.665,.635),(.789,0,.064,.451,.46),
                          (.893,0,.074,.155,.168)], enamel,n=24)
    for i in range(8):
        a=i*tau/8
        cord([(w*sin(a),y-d*cos(a),z) for z,y,w,d in
              [(.31,.022,.755,.733),(.47,.036,.757,.718),(.624,.058,.671,.639),
               (.797,.064,.456,.463),(.907,.074,.146,.169)]],.032,brass)
    plate('Crown socket',[(.821,0,.069,.261,.258),(.944,0,.069,.177,.174)],bronze,n=12)
    cord(oval(.941,0,.069,.177,.174,n=12),.028,trim,loop=True)
    plate('Crown thorn',[(.943,0,.069,.146,.146),(1.031,0,.073,.108,.101),
                         (1.273,0,.128,.006,.006)],steel,n=8)
    plate('Brow',[(.181,0,.016,.788,.783),(.375,0,.016,.799,.787)],iron,dip=.086)
    for z,r in [(.185,.031),(.378,.022)]:
        cord(oval(z,0,.016,.791,.791,dip=.086),r,trim,loop=True)
    for i in range(1,16):
        a=i*tau/16
        stud((.795*sin(a),.016-.79*cos(a),.284-.08*max(0,cos(a))**4))
    # The back skirt leaves a wide opening for the skull and glowing sockets.
    rows=[]
    for j in range(3):
        rows.append([((.751+.028*j)*sin(a),-(.713+.016*j)*cos(a),.218-j*.258)
                     for a in [1.002+i*(tau-2.004)/32 for i in range(33)]])
    faces=[(i,i+1,i+34,i+33) for k in range(2) for i in range(k*33,k*33+32)]
    skirt=mesh('Neck guard',sum(rows,[]),faces,enamel)
    skirt.modifiers.new('Gauge','SOLIDIFY').thickness=.044
    cord(rows[-1],.034,brass)
    for s in (-1,1):
        pts=[(.514,.204),(.768,.221),(.818,-.302),(.651,-.541),(.491,-.398),(.61,-.097)]
        polygon('Cheek guard',[(s*x,z) for x,z in pts],-.196,.29,iron,.028)
        cord([(s*x,-.489,z) for x,z in pts[1:]],.026,brass)
        stud((s*.682,-.501,.022),.078,trim)
        for z in (-.177,-.275):
            cord([(s*.634,-.49,z-.044),(s*.755,-.49,z)],.018,black)
        # Short rear-swept horns with banded bases
        rings=[oval(z,s*x,y,w,d,n=10) for x,y,z,w,d in
               [(.605,.031,.271,.188,.207),(.819,.079,.386,.169,.172),
                (.974,.147,.519,.13,.137),(1.05,.192,.727,.077,.082),
                (1.049,.282,.966,.006,.006)]]
        loft('Iron horn',rings,iron,.009)
        for n in (1,2):
            cord(rings[n],.027,brass,loop=True)
    polygon('Keystone',[(0,-.042),(.16,.24),(0,.607),(-.16,.24)],-.733,.088,brass)
    polygon('Brow inset',[(0,.103),(.071,.246),(0,.406),(-.071,.246)],-.826,.028,enamel)


def armour(steel):
    group('Cuirass')
    for i in range(3):
        z=1.637+i*.187
        w=.575+i*.071
        plate('Fauld',[(z,0,0,w,.415+.032*i),(z+.21,0,0,w+.042,.458+.032*i)],
              iron if i<2 else enamel,n=16,dip=.09)
        cord(oval(z,0,0,w,.42+.032*i,n=16,dip=.09),.022,brass,loop=True)
    plate('Breastplate',[(2.026,0,0,.709,.497),(2.283,0,0,.821,.545),
                         (2.49,0,0,.622,.431)],enamel,n=16,dip=.103)
    cord(oval(2.041,0,0,.723,.508,n=16,dip=.103),.036,brass,loop=True)
    for s in (-1,1):
        cord([(0,-.514,1.954),(.211*s,-.541,2.133),(.503*s,-.431,2.344)],.023,trim)
    for s in (-1,1):
        group('Fortress pauldron',(s*.86,0,2.307),(0,-s*23,0))
        for i in range(3):
            w=.412+i*.042
            z=-.372+i*.153
            plate('Overlapping plate',[(z,0,0,w,w),(z+.137,0,0,w-.004,w),
                    (z+.274,0,0,w*.697,w*.695),(z+.353,0,0,.143,.154)],
                  enamel if i==2 else iron,n=12,dip=.047)
            cord(oval(z,0,0,w,w,n=12,dip=.047),.028,brass,loop=True)
        for a in (-.53,0,.53):
            stud((.493*sin(a),-.49*cos(a),.026))
        for x,y,h in [(0,-.213,.482),(.249,.011,.467),(.009,.156,.49)]:
            plate('Shoulder thorn',[(.168,x,y,.106,.106),(.271,x*1.12,y*1.12,.093,.093),
                   (h,x*1.55,y*1.55,.003,.003)],steel,n=7)
            cord(oval(.267,x*1.12,y*1.12,.095,.095,n=7),.018,brass,loop=True)
    group('Gorget')
    plate('Scarf',[(2.412,0,0,.715,.534),(2.521,0,0,.751,.54),
                   (2.622,0,0,.5,.376)],indigo,dip=.212)
    cord(oval(2.413,0,0,.715,.543,dip=.212),.02,trim,loop=True)


def cloak():
    group('Siege cloak')

    def fold(u,t):
        wave=cos(4*pi*u+1.4*t)
        rag=.118*abs(sin(4*pi*u))+.043*sin(13*pi*u)
        return ((.589+.629*t)*u-.223*t*t,
                .496+.504*t-(.234+.27*t)*u*u+(.047+.065*t)*wave,
                2.519-2.337*t+t**4*(.438*abs(u)+rag))

    rows=[[fold(i/48,j/26) for i in range(-48,49)] for j in range(27)]
    faces=[(i,i+1,i+98,i+97) for j in range(26) for i in range(97*j,97*j+96)]
    cloth=mesh('Split mantle',sum(rows,[]),faces,indigo)
    for face in cloth.data.polygons:
        face.use_smooth=True
    cloth.modifiers.new('Lining','SOLIDIFY').thickness=.037
    for i in (0,-1):
        cord([row[i] for row in rows],.019,bronze)
    cord([(x,y+.027,z) for x,y,z in rows[-2]],.016,brass)

    def stitch(path):
        pts=[]
        for (u,t),(v,r) in zip(path,path[1:]):
            for j in range(10):
                x,y,z=fold(u+(v-u)*j/10,t+(r-t)*j/10)
                pts.append((x,y+.022,z))
        cord(pts,.022,brass,'Braid')
    for s in (-1,1):
        stitch([(0,.153),(s*.423,.281),(s*.402,.478),(0,.71)])
        stitch([(s*.247,.342),(0,.251)])
        stitch([(s*.174,.349),(s*.145,.459),(0,.567)])


def tower(bone, ivory, steel):
    group('Ossuary shield',(.802,-1.029,1.424),(4,-6,13))
    outline=[(0,-1.314),(.674,-1.003),(.849,-.712),(.945,.847),
             (.714,1.074),(.361,1.102),(0,1.251),(-.361,1.102),
             (-.714,1.074),(-.945,.847),(-.849,-.712),(-.674,-1.003)]

    def layer(k,y,d,m):
        polygon('Shield',[(x*k,z*k) for x,z in outline],y,d,m,.026)

    layer(1,.128,.193,wood)
    layer(1.007,-.051,.104,iron)
    layer(.933,-.151,.047,brass)
    layer(.886,-.186,.046,enamel)
    for k,y,m in [(.983,-.147,steel),(.884,-.233,trim)]:
        cord([(x*k,y,z*k) for x,z in outline],.02,m,loop=True)
    # Reinforced spine, brass wing ribs, and a raised funerary mask.
    polygon('Spine',[(0,-1.147),(.122,-.711),(.107,.768),(0,1.107),
                     (-.107,.768),(-.122,-.711)],-.227,.041,brass)
    polygon('Recess',[(0,-.917),(.047,-.664),(.047,.732),(0,.957),
                      (-.047,.732),(-.047,-.664)],-.266,.023,black)
    for s in (-1,1):
        for i in range(5):
            t=i/4
            stud((s*(.787+.085*t),-.187,-.647+1.441*t),.041)
        for i in [1,4,5]:
            x,z=outline[i]
            stud((x*s*.925,-.208,z*.925),.047)
        for i in range(3):
            z=.403-.202*i
            w=.755-.059*i
            points=[(.225,z-.076),(w,z+.278),(w-.049,z+.075),(.266,z-.24)]
            polygon('Pinion',[(x*s,h) for x,h in points],-.236,.061,brass,.016)
            cord([(s*.307,-.299,z-.081),(s*(w-.059),-.299,z+.17,.24)],.018,trim)
        cord([(s*.097,-.248,-.729),(s*.491,-.248,-.481),(s*.705,-.248,-.201)],
             .032,brass)
        polygon('Shoe',[(s*x,z) for x,z in [(.477,-.96),(.684,-.961),(.843,-.659),
                                              (.844,-.375),(.73,-.523)]],-.194,.088,iron)
        stud((s*.727,-.286,-.721),.039)
        # Back battens
        for z in (-.635,.593):
            cord([(s*.794,.124,z),(0,.124,z)],.071,bronze)
            stud((s*.704,.191,z),.052)
        cord([(s*.473,.149,-.543),(s*.473,.149,.536)],.027,hide)
    stud((0,-.208,-1.21),.047)
    cord([(0,.126,-.396),(0,.326,-.316),(0,.326,.352),(0,.129,.438)],.058,hide)
    for r,m,w in [(.398,bronze,.063),(.428,trim,.022),(.353,steel,.018)]:
        ring(0,-.324,.142,r,w,m)
    ball('Boss',(0,-.304,.141),(.372,.074,.371),black)
    skull=[(0,.455),(.177,.421),(.272,.31),(.292,.139),(.226,.065),
           (.244,-.008),(.157,-.051),(.116,-.138),(-.116,-.138),
           (-.157,-.051),(-.244,-.008),(-.226,.065),(-.292,.139),(-.272,.31),(-.177,.421)]
    polygon('Ivory relief',skull,-.363,.091,bone,.031)
    for s in (-1,1):
        ball('Socket',(.131*s,-.457,.12),(.104,.023,.069),black,-21*s)
        ball('Nasal slit',(.021*s,-.455,.01),(.023,.014,.047),black,-14*s)
    for i in range(-2,3):
        ball('Tooth',(i*.052,-.436,-.119),(.023,.017,.064-.009*abs(i)),ivory)
    for x,z in [(-.663,.902),(.54,-.482),(-.508,-.611)]:
        cord([(x,-.238,z,.26),(x-.068,-.238,z-.088),(x-.11,-.238,z-.248,.01)],.012,black)


def axe(steel, rust):
    group('Headsman axe',(-1.26,-.736,1.62),(6,-21,-9))
    plate('Haft',[(-1.116,0,0,.093,.093),(.976,0,0,.083,.083)],wood,n=12)
    for z,r,h in [(-1.146,.114,.177),(-.91,.103,.051),(-.39,.112,.074),
                  (.306,.101,.063),(.398,.118,.093),(.923,.136,.107)]:
        plate('Ferrule',[(z,0,0,r,r),(z+h,0,0,r,r)],brass,n=12)
    plate('Wrap',[(-.324,0,0,.101,.101),(.312,0,0,.097,.097)],hide)
    blade=[(-.052,.939),(-.326,.979),(-.509,1.122),(-.613,1.291),
           (-.758,1.086),(-.826,.821),(-.764,.781),(-.827,.754),
           (-.788,.489),(-.679,.248),(-.568,.123),(-.517,.369),
           (-.386,.564),(-.221,.646),(-.052,.636)]
    polygon('Chipped edge',blade,.065,.132,steel,.012)
    inset=[(-.035,.933),(-.371,.953),(-.583,1.148),(-.689,.885),
           (-.682,.617),(-.572,.349),(-.367,.586),(-.035,.663)]
    for s in (-1,1):
        polygon('Axe cheek',inset,.111*s+.035,.07,rust,.016)
        cord([(-.138,.142*s,.81),(-.48,.142*s,.81),(-.574,.142*s,.64,.1)],.019,brass)
        stud((-.398,.143*s,.805),.044)
    polygon('Poll',[(.067,.652),(.288,.692),(.571,.612),(.342,.865),(.063,.953)],.102,.204,rust)
    plate('Socket',[(.516,0,0,.154,.156),(.96,0,0,.158,.162)],iron,n=8)
    for z in (.55,.927):
        cord(oval(z,0,0,.163,.168,n=8),.022,trim,loop=True)
    stud((0,-.152,.755),.082,brass)
    plate('Top spike',[(1.018,0,0,.105,.105),(1.247,0,0,.006,.006)],steel,n=7)


def equip(bone,ivory,steel,rust):
    helm(steel)
    armour(steel)
    cloak()
    tower(bone,ivory,steel)
    axe(steel,rust)
