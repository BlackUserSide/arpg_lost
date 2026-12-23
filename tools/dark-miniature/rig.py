"""Build rigid bone bindings and sample the project's animation clips in Blender."""
import sys
import json
from pathlib import Path
from math import sin, cos, pi, tau, radians
import bpy as b
from mathutils import Euler, Vector as V, Matrix

sys.dont_write_bytecode=True
role,folder,*options=sys.argv[sys.argv.index('--')+1:]
out=Path(folder).resolve()/role
out.mkdir(parents=True,exist_ok=True)
config=json.loads(Path('src/render/sprites.json').read_text())
clips=config['characters'][role]
layout=config['layouts'].get(role,config)
scene=b.context.scene
objects=b.data.objects
root=next(o for o in scene.objects if o.type=='EMPTY' and not o.parent)
root.rotation_euler.z=0
b.context.view_layer.update()
source=list(root.children)
sides=(-1,1)
heroes=('knight','ranger','mage')
robes=role in ('mage','cultist','necromancer')
paired=role in ('ranger','skeleton_archer','gravedigger')
heights={'knight':(4.57,64),'ranger':(4.24,62),'mage':(4.5,62),
         'skeleton_warrior':(4.07,62),'skeleton_archer':(4.06,58),'skeleton_minion':(3.94,52),
         'shieldbearer':(4.46,66),'bone_thrower':(3.94,56),'gravedigger':(4.12,58),
         'cultist':(4.68,62),'necromancer':(4.73,108)}


def base(obj):
    return obj.name.split('.')[0]


def side(obj):
    return 1 if obj.location.x>0 else -1


def suffix(s):
    return '.L' if s==1 else '.R'


def find(names,s):
    return next(o for o in source if base(o) in names and side(o)==s)


arm=b.data.armatures.new('Miniature')
rig=objects.new('Motion',arm)
scene.collection.objects.link(rig)
rig.parent=root
rig.show_in_front=True
arm.display_type='STICK'
b.context.view_layer.objects.active=rig
rig.select_set(True)
b.ops.object.mode_set(mode='EDIT')


def bone(name,start,end,parent=None):
    obj=arm.edit_bones.new(name)
    obj.head=start
    obj.tail=end
    if parent:
        obj.parent=arm.edit_bones[parent]


bone('Body',(0,0,1.37),(0,0,1.54))
bone('Spine',(0,0,1.54),(0,0,2.49),'Body')
bone('Head',(0,0,2.49),(0,0,3.71),'Spine')
bone('Cape',(0,.36,2.34),(0,.61,1.01),'Spine')
bindings={}
legs={}
for s in sides:
    h=suffix(s)
    if role in heroes:
        boot=find({'Left leg','Right leg','Trail boots','Boot'},s)
        hip=V((s*.31,0,1.37))
        knee=V((boot.location.x*.94,boot.location.y-.06,.9))
        ankle=boot.location+V((0,0,.197))
        for part in boot.children:
            if base(part) in ('Thigh','Breeches'):
                bindings[part]='Thigh'+h
            elif max((part.matrix_world@V(point)).z for point in part.bound_box)<.505:
                bindings[part]='Foot'+h
        bindings[boot]='Shin'+h
    else:
        hip,knee,ankle=[find({name},s).location.copy() for name in ('Femur','Shin','Foot')]
    legs[s]=(hip,knee,ankle)
    bone('Thigh'+h,hip,knee,'Body')
    bone('Shin'+h,knee,ankle,'Thigh'+h)
    bone('Foot'+h,ankle,ankle+V((0,-.41,-.11)),'Shin'+h)
    shoulder=find({'Upper arm','Sword arm','Shield arm','Upper sleeve','Sleeve'},s).location
    elbow=find({'Forearm','Vambrace','Bell sleeve'},s).location
    if role=='knight':
        wrist=V((s*1.22,-.504,1.38))
    else:
        wrist=find({'Hand','Grasp','Staff hand','Spell hand','Glove'},s).location
    bone('Arm'+h,shoulder,elbow,'Spine')
    bone('Forearm'+h,elbow,wrist,'Arm'+h)
    bone('Hand'+h,wrist,wrist+V((0,-.21,0)),'Forearm'+h)
    bone('Prop'+h,wrist,wrist+V((0,0,.35)),'Hand'+h)
b.ops.object.mode_set(mode='OBJECT')
bones=rig.pose.bones
groups={
    'Head':{'Skull','Sallet','Hood','Bastion helm','Helm','Cowl','Astronomer hat'},
    'Body':{'Apron','Grave light','Vestment','Grimoire','Elixir','Hip pouch'},
    'Cape':{'Mantle','Raven mantle','Siege cloak','Travelling cloak'},
    'Prop.R':{'Chipped sword','Dawnblade','Headsman axe','Soul staff','Lunar staff',
              'Short crossbow','Grave axe','Briar crossbow'},
    'Prop.L':{'Eclipse shield','Ossuary shield','Astral flame'},
}
limbs={
    'Arm':{'Upper arm','Sword arm','Shield arm','Upper sleeve','Sleeve'},
    'Forearm':{'Forearm','Vambrace','Bell sleeve','Manacle'},
    'Hand':{'Hand','Grasp','Glove','Spell hand','Staff hand'},
    'Prop':{'Summoning flame'},'Thigh':{'Femur'},'Shin':{'Shin','Knee'},'Foot':{'Foot'}
}
for ob in source:
    label=base(ob)
    if ob in bindings:
        continue
    target=next((k for k,v in groups.items() if label in v),'Spine')
    for k,v in limbs.items():
        if label in v:
            target=k+suffix(side(ob))
    if label=='Throwing bone' and ob.location.x<0:
        target='Prop.R'
    if label=='Mantle' and role!='knight':
        target='Body' if role=='mage' else 'Spine'
    if label=='Watchful eye' and ob.location.z<1.3:
        target='Body'
    bindings[ob]=target

# Preserve the source transform even when reparenting a nested object.
world={ob:ob.matrix_world.copy() for ob in bindings}
for ob,target in bindings.items():
    ob.parent=rig
    ob.parent_type='BONE'
    ob.parent_bone=target
    ob.matrix_parent_inverse=Matrix.Identity(4)
b.context.view_layer.update()
for ob,matrix in world.items():
    ob.matrix_world=matrix
b.context.view_layer.update()
for ob,matrix in world.items():
    assert (ob.matrix_world.translation-matrix.translation).length<.001,ob.name


def ease(x):
    x=max(0,min(x,1))
    return x*x*(3-2*x)


def orient(key,x=0,y=0,z=0,delta=(0,0,0)):
    # Express model-space rotations in each bone's local rest basis.
    p=bones[key]
    q=p.bone.matrix_local.to_quaternion()
    rot=Euler(tuple(map(radians,(x,y,z)))).to_quaternion()
    p.rotation_quaternion=q.inverted()@rot@q
    p.location=q.inverted()@V(delta)


def stride(s,phase,bob):
    # Plant the support foot, then lift the other in an arc. Solve the knee
    # using the rest lengths so the lower and upper leg meet throughout.
    hip,knee,ankle=legs[s]
    h=suffix(s)
    t=(phase+(.5 if s>0 else 0))%1
    step=.224 if robes else .434
    lift=(.141 if robes else .304)*sin(pi*(t-.5)*2)**2 if t>.5 else 0
    goal=V((ankle.x,-step*cos(tau*t),ankle.z+lift-bob))
    a=knee-hip
    c=ankle-knee
    reach=goal-hip
    length=min(reach.length,a.length+c.length-.0001)
    axis=reach.normalized()
    forward=V((0,-1,0))
    pole=(forward-axis*axis.dot(forward)).normalized()
    d=(length**2+a.length_squared-c.length_squared)/(2*length)
    upper=axis*d+pole*max(0,a.length_squared-d*d)**.5
    lower=axis*length-upper
    r=a.rotation_difference(upper)
    f=c.rotation_difference(lower)
    toe=Euler((-.32*lift,0,0)).to_quaternion()
    for name,rot in [('Thigh',r),('Shin',r.inverted()@f),('Foot',f.inverted()@toe)]:
        p=bones[name+h]
        q=p.bone.matrix_local.to_quaternion()
        p.rotation_quaternion=q.inverted()@rot@q


def aim_pair(pivot,angles,offset):
    # One rigid prop, two wrist targets. Solve both elbows in the chest frame.
    rot=Euler(tuple(map(radians,angles))).to_quaternion()
    for s in sides:
        arm,fore,hand=[bones[k+suffix(s)] for k in ('Arm','Forearm','Hand')]
        a,bend,c=[p.bone.head_local for p in (arm,fore,hand)]
        target=pivot+rot@(c-pivot)+V(offset)
        upper=bend-a
        lower=c-bend
        reach=target-a
        axis=reach.normalized()
        length=min(reach.length,upper.length+lower.length-.001)
        # Let the shoulder follow a distant grip.
        follow=reach-axis*length
        pole=V((s*.59,.22,-1))
        right=(pole-axis*axis.dot(pole)).normalized()
        d=(length**2+upper.length_squared-lower.length_squared)/(2*length)
        v=axis*d+right*max(0,upper.length_squared-d*d)**.5
        r=upper.rotation_difference(v)
        f=lower.rotation_difference(axis*length-v)
        arm.location=arm.bone.matrix_local.to_quaternion().inverted()@follow
        for p,change in ((arm,r),(fore,r.inverted()@f),(hand,f.inverted()@rot)):
            q=p.bone.matrix_local.to_quaternion()
            p.rotation_quaternion=q.inverted()@change@q


def pose(clip,t):
    for p in bones:
        p.matrix_basis=Matrix.Identity(4)
    phase=t*tau
    wave=sin(phase)
    chest=twist=tilt=lean=drop=turn=nod=sway=0
    bend=0
    run=clip=='run'
    ax=[0,0]
    fx=[0,0]
    wx=[0,0]
    spread=[0,0]
    swing=[0,0]
    shift=0
    if clip in ('idle','sit'):
        chest=2.4*wave
        nod=2.6*sin(phase-.6)
        twist=2.2*cos(phase)
        sway=2.8*wave
        ax=[-3*wave,-3*wave]
        if clip=='sit':
            drop=-1.003
            lean=7
            bend=-112
            sway=-48
            nod+=7
            ax=[-36,-36]
            for s in sides:
                bones['Prop'+suffix(s)].scale=(.001,)*3
    elif run:
        drop=-.133+.065*cos(2*phase)
        chest=7+2*sin(phase*2)
        nod=-4+3*cos(phase*2)
        twist=-6*cos(phase)
        sway=-14-6*sin(phase*2)
        strength=8 if paired else 13 if robes else 24
        ax=[strength*cos(phase),(-1 if not paired else 1)*strength*cos(phase)]
        if not paired:
            fx=[-11+5*wave,-11-5*wave]
    elif clip=='hit':
        k=sin(pi*t**.6)
        chest=-19*k
        nod=-11*k
        twist=12*k
        spread=[17*k]*2
        ax=[16*k]*2
        drop=-.106*k
    elif clip=='death':
        k=ease(t/.825)
        recoil=sin(pi*t)
        lean=-86*k
        drop=-.739*k+.093*sin(3*pi*t)
        shift=-.425*k
        tilt=7*recoil
        nod=17*k
        spread=[33*k]*2
        ax=[-18*recoil]*2
        bend=-21*recoil
        sway=-19*k
        if role in ('mage','necromancer','shieldbearer'):
            wx[0]=64*k
        if role in ('knight','skeleton_warrior'):
            wx[0]=-76*k
    elif clip=='spawn':
        k=1-ease(t)
        drop=-heights[role][0]*.81*k
        chest=24*k
        nod=19*k-8*sin(t*pi)
        ax=[-46*k,-46*k]
        sway=12*k
    elif clip in ('roll','teleport'):
        lean=360*ease(t)
        drop=.681*sin(pi*t)
        nod=24*sin(pi*t)
        ax=[-53*sin(pi*t)]*2
        if clip=='teleport':
            lean=0
            turn=360*ease(t)
            spread=[42*sin(pi*t)]*2
        else:
            bend=-64*sin(pi*t)
            drop=1.36*sin(pi*t)
    elif clip in ('dash','cry','nova'):
        k=sin(pi*t)
        if clip=='dash':
            chest=21*k
            twist=-28*k
            ax=[32*k,-46*k]
            sway=-23*k
            drop=-.136*k
        else:
            chest=-17*k
            ax=[-72*k,-72*k]
            spread=[32*k]*2
            nod=-9*k
            fx=[-21*k]*2
    elif clip in ('cast_summon','cast_nova','cast_spears'):
        # Telegraph progresses with the live cast timer. Release on the final frame.
        wind=ease(t/.73)
        strike=ease((t-.71)/.29)
        chest=-12*wind+28*strike
        nod=6*wind-11*strike
        drop=-.145*strike
        if role=='bone_thrower':
            ax=[-31*wind+96*strike,-24*wind+48*strike]
            fx=[-16*wind+28*strike,0]
            twist=-12*wind+24*strike
            if t>.96:
                bones['Prop.R'].scale=(.001,)*3
        elif role=='gravedigger':
            ax=[-79*wind+117*strike]*2
        elif clip=='cast_summon':
            ax=[-69*wind+29*strike]*2
            spread=[17*wind]*2
            wx[0]=36*wind if role=='necromancer' else 0
        else:
            ax=[-54*wind+69*strike,-24*wind]
            wx[0]=45*wind+33*strike
            twist=16*strike
    else:
        wind=ease(t/.3)
        strike=ease((t-.28)/.27)
        relax=1-ease((t-.58)/.42)
        k=wind*relax
        hit=strike*relax
        chest=-7*k+21*hit
        twist=(-25*k+58*hit)
        drop=-.086*hit
        if paired:
            ax=[-28*k+11*hit]*2
            twist=-21*k
            chest=-6*k+3*hit
            if clip=='volley':
                twist+=12*sin(t*4*pi)*k
            if clip=='trap':
                chest=33*k
                ax=[15*k]*2
        elif role=='mage':
            ax=[-39*k+28*hit,-26*k]
            wx[0]=37*k+34*hit
            if clip=='fireball':
                ax[1]=-68*k+24*hit
                twist=-28*hit
                bones['Prop.L'].scale=(1+.64*k,)*3
        elif role=='shieldbearer':
            ax=[-97*k+104*hit,-11*k]
            wx[0]=72*hit
        else:
            ax=[-103*k+51*hit,13*k]
            fx[0]=-22*k
            wx[0]=18*hit
            swing[0]=-35*k+85*hit
            if clip=='cleave':
                twist=-58*k+137*hit
                ax[0]=-58*k
                swing[0]=-45*k+99*hit
            if role=='skeleton_minion':
                ax=[-43*k+29*hit,-17*hit]
                fx=[-35*k+67*hit,16*hit]
    orient('Body',lean,tilt,turn,(0,shift,drop))
    orient('Spine',chest,0,twist)
    orient('Head',nod,0,-twist*.46)
    orient('Cape',sway)
    for i,s in enumerate(sides):
        h=suffix(s)
        if run:
            stride(s,t,drop)
        elif bend:
            orient('Thigh'+h,bend)
            orient('Shin'+h,47 if clip=='sit' else -bend)
        orient('Arm'+h,ax[i],-s*spread[i],swing[i])
        orient('Forearm'+h,fx[i])
        orient('Hand'+h,wx[i])
        if role in ('mage','necromancer') and i==0 and clip in ('run','idle'):
            orient('Hand'+h,-ax[i]-fx[i]-chest)
        if role=='cultist' or (i==1 and role in ('mage','necromancer')):
            orient('Prop'+h,0,0,15*wave,(0,0,.067*wave))
    if paired and clip in ('attack','volley'):
        aim_pair(V((0,-1,1.84)),(0,-6*k,-31*k),(-.131*k,.108*hit,.28*k))
    if role=='gravedigger' and clip=='cast_summon':
        aim_pair(V((0,-1,1.735)),(0,21*wind-90*strike,0),
                 (0,-.089*wind-.096*strike,.643*wind-.482*strike))


rig.animation_data_create()
scene.render.fps=30
actions={}
for clip,info in clips.items():
    action=b.data.actions.new(clip)
    actions[clip]=action
    action.use_fake_user=True
    rig.animation_data.action=action
    count=info['frames']
    # Retain an explicit matching end key on cycles for editing in Blender.
    for i in range(count+int(info['loop'])):
        pose(clip,i/(count if info['loop'] else count-1))
        for p in bones:
            for path in ('location','rotation_quaternion','scale'):
                p.keyframe_insert(data_path=path,frame=1+i,group=p.name)
    action['game_fps']=info['fps']
    action['loop']=info['loop']


def select(clip):
    rig.animation_data.action=actions[clip]
    rig.animation_data.action_slot=actions[clip].slots[0]
    scene.frame_end=clips[clip]['frames']
    scene.frame_set(1)


select('idle')
root.rotation_euler.z=radians(13)
scene.render.fps=round(clips['idle']['fps'])
scene.render.fps_base=scene.render.fps/clips['idle']['fps']
scene.render.filepath='//preview/'
b.ops.wm.save_as_mainfile(filepath=str(out/(role+'.blend')),compress=True)
if 'rig' in options:
    sys.exit(0)
# Orthographic gameplay camera. Crop around the anchor with room for falls.
size=layout['frameSize'] if role=='necromancer' else 144
origin=layout['originY'] if role=='necromancer' else 96
units,pixels=heights[role]
px=pixels/(units*cos(pi/6))
cam=scene.camera
cam.data.ortho_scale=size/px
cam.location=(0,-12*cos(pi/6),6+(origin-size/2)/px/cos(pi/6))
cam.rotation_euler=(pi/3,0,0)
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=size*2
scene.render.use_persistent_data=True
scene.render.image_settings.compression=12
scene.cycles.samples=5
scene.cycles.max_bounces=2
scene.cycles.use_denoising=True
if '--optix' in options:
    options.remove('--optix')
    pref=b.context.preferences.addons['cycles'].preferences
    pref.compute_device_type='OPTIX'
    pref.refresh_devices()
    for device in pref.devices:
        device.use=device.type=='OPTIX'
    scene.cycles.device='GPU'
    scene.cycles.denoiser='OPTIX'
    scene.cycles.samples=12
ground=objects['Studio floor']
ground.is_holdout=True
ground.visible_shadow=False
for clip,info in clips.items():
    if options and clip not in options:
        continue
    select(clip)
    # Camp miniatures are displayed at up to 2.5 times the gameplay scale.
    scene.render.resolution_x=scene.render.resolution_y=size*(config['sitScale'] if clip=='sit' else 2)
    ground.hide_render=clip not in ('spawn','sit')
    for row,direction in enumerate(info.get('rows',range(8))):
        root.rotation_euler.z=radians(-90-direction*45)
        for i in range(info['frames']):
            scene.frame_set(i+1)
            scene.render.filepath=str(out/f'{clip}-{row*info["frames"]+i}.png')
            b.ops.render.render(write_still=True)
