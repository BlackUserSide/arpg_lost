"""Shared geometry, materials and ortho studio for Blender character studies."""
import bpy as b
import sys
from math import sin, cos, pi, radians, copysign, tau
from mathutils import Vector as V
from pathlib import Path

args = sys.argv[sys.argv.index('--')+1:]
out = Path(args[0]).resolve()
out.mkdir(parents=True, exist_ok=True)
mode = args[1] if len(args)>1 else 'draft'
b.ops.wm.read_factory_settings(use_empty=True)
scene = b.context.scene
root = b.data.objects.new('Character', None)
scene.collection.objects.link(root)
parent = root


def group(name, pos=(0,0,0), rot=(0,0,0), owner=root):
    global parent
    parent = b.data.objects.new(name, None)
    scene.collection.objects.link(parent)
    parent.parent = owner
    parent.location = pos
    parent.rotation_euler = tuple(map(radians,rot))
    return parent


def material(name, color, metal=0, rough=.5, glow=0):
    m = b.data.materials.new(name)
    m.diffuse_color = (*color,1)
    tree = m.node_tree
    p = tree.nodes.get('Principled BSDF')
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    if glow:
        p.inputs['Emission Color'].default_value = (*color,1)
        p.inputs['Emission Strength'].default_value = glow
        p.inputs['Base Color'].default_value = (*color,1)
        return m
    # Use the character root so the grain rotates with the character.
    tex = tree.nodes.new('ShaderNodeTexNoise')
    tex.location = (-680,120)
    pos = tree.nodes.new('ShaderNodeTexCoord')
    pos.object = root
    pos.location = (-900,120)
    tree.links.new(pos.outputs['Object'], tex.inputs['Vector'])
    tex.inputs['Scale'].default_value = 8 if metal else 28
    tex.inputs['Detail'].default_value = 5
    ramp = tree.nodes.new('ShaderNodeValToRGB')
    ramp.location = (-450,180)
    for e,f,t in zip(ramp.color_ramp.elements,(.47,1.24),(.29,.71)):
        e.position = t
        e.color = (*[c*f for c in color],1)
    tree.links.new(tex.outputs['Fac'], ramp.inputs[0])
    tree.links.new(ramp.outputs[0], p.inputs['Base Color'])
    bump = tree.nodes.new('ShaderNodeBump')
    bump.location = (-350,-145)
    bump.inputs['Strength'].default_value = .16
    bump.inputs['Distance'].default_value = .009 if metal else .003
    tree.links.new(tex.outputs['Fac'],bump.inputs['Height'])
    tree.links.new(bump.outputs[0],p.inputs['Normal'])
    return m


iron = material('Midnight steel',(.027,.046,.054),.72,.42)
blue = material('Blued bevel',(.045,.079,.089),.68,.42)
black = material('Recess',(.006,.008,.012),.15)
brass = material('Old brass',(.415,.175,.052),.77,.34)
gold = material('Burnished edges',(.808,.416,.113),.77,.275)
bronze = material('Patina',(.21,.07,.019),.63,.42)
hide = material('Oiled leather',(.057,.021,.014),0,.56)
stage = material('Slate',(.022,.026,.036),0,.85)


def finish(obj, name, mat, bevel=0):
    obj.name = name
    obj.parent = parent
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new('Rounded edges','BEVEL')
        mod.width = bevel
        mod.segments = 3
        obj.modifiers.new('Normals','WEIGHTED_NORMAL')
    return obj


def mesh(name, verts, faces, mat, bevel=0):
    data = b.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    ob = b.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    return finish(ob,name,mat,bevel)


def ball(name, pos, size, mat, rot=0):
    b.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,location=pos)
    ob = b.context.object
    ob.scale = size
    ob.rotation_euler.y = radians(rot)
    for p in ob.data.polygons:
        p.use_smooth = True
    return finish(ob,name,mat)


def loft(name, rings, mat, bevel=.01, closed=True):
    n = len(rings[0])
    top = n*(len(rings)-1)
    faces = [(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j)
             for i in range(len(rings)-1) for j in range(n)]
    if closed:
        faces += [tuple(reversed(range(n))),tuple(range(top,top+n))]
    return mesh(name,sum(rings,[]),faces,mat,bevel)


def oval(z,x,y,w,d,n=20,power=1,dip=0):
    def f(a):
        return copysign(abs(a)**power,a)
    return [(x+w*f(sin(i*tau/n)), y-d*f(cos(i*tau/n)), z-dip*max(0,cos(i*tau/n))**4)
            for i in range(n)]


def plate(name,rows,mat,bev=.015,**kw):
    return loft(name,[oval(*r,**kw) for r in rows],mat,bev)


def cord(pts,r,mat,name='Inlay',loop=False):
    curve = b.data.curves.new(name,'CURVE')
    curve.dimensions='3D'
    curve.bevel_depth=r
    curve.bevel_resolution=2
    curve.use_fill_caps=True
    sp=curve.splines.new('POLY')
    sp.points.add(len(pts)-1)
    for p,v in zip(sp.points,pts):
        p.co=(*v[:3],1)
        if len(v)>3:
            p.radius=v[3]
    sp.use_cyclic_u=loop
    obj=b.data.objects.new(name,curve)
    scene.collection.objects.link(obj)
    return finish(obj,name,mat)


def polygon(name,points,y,depth,mat,bev=.01):
    return loft(name,[[(x,v,z) for x,z in points] for v in (y,y-depth)],mat,bev)


def ring(x,y,z,r,width,mat):
    cord([(x+r*cos(i*tau/48),y,z+r*sin(i*tau/48)) for i in range(48)],width,mat,'Filigree',True)


def render(filename, hero_height, pixel_height, offset=.25, center=2.24, scale=5.29, flank_x=0, resolution=1200, samples=24, crop=112, foot=82):
    global parent
    # Studio
    parent=None
    b.ops.mesh.primitive_plane_add(size=80,location=(0,0,.009))
    ground=finish(b.context.object,'Studio floor',stage)
    scene.world=b.data.worlds.new('Dusk')
    scene.world.color=(.24,.27,.37)
    def area(name,pos,watts,color,size,target=(0,0,2)):
        b.ops.object.light_add(type='AREA',location=pos)
        ob=b.context.object
        ob.name=name
        ob.data.energy=watts
        ob.data.color=color
        ob.data.shape='DISK'
        ob.data.size=size
        ob.rotation_euler=(V(target)-V(pos)).to_track_quat('-Z','Y').to_euler()

    area('Softbox',(-3.6,-4.6,7.4),680,(1,.831,.662),4)
    area('Skylight',(4,-2.8,5.4),402,(.58,.774,1),3)
    area('Halo',(-2,3,5.45),1050,(1,.536,.211),2.55)
    area('Edge',(3,2.1,3.9),520,(.75,.86,1),2.1)
    area('Bounce',(0,-4,1),105,(1,.65,.47),2.6)
    b.ops.object.camera_add()
    cam=scene.camera=b.context.object
    cam.data.type='ORTHO'
    scene.render.engine='CYCLES'
    scene.cycles.samples=6 if mode=='draft' else samples
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=4
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.use_file_extension=True


    def shot(name,yaw,elevation,width,height,scale,focus):
        a=radians(elevation)
        root.rotation_euler.z=radians(yaw)
        cam.location=V(focus)+V((0,-cos(a),sin(a)))*12
        cam.rotation_euler=(V(focus)-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.ortho_scale=scale
        scene.render.resolution_x=width
        scene.render.resolution_y=height
        scene.render.filepath=str(out/(name+'.png'))
        if name=='portrait' and mode=='final':
            for screen in b.data.screens:
                for area_ui in screen.areas:
                    if area_ui.type=='VIEW_3D':
                        space=area_ui.spaces.active
                        space.region_3d.view_perspective='CAMERA'
                        space.overlay.show_overlays=False
                        space.shading.color_type='MATERIAL'
            b.ops.wm.save_as_mainfile(filepath=str(out/filename),compress=True)
        b.ops.render.render(write_still=True)


    if mode=='draft':
        shot('side',68,9,550,550,scale,(flank_x,0,center))
        shot('rear',145,9,550,550,scale,(offset,0,center))
        shot('draft',13,10,720,720,scale,(-offset,0,center))
    elif mode=='final':
        for name,yaw in [('portrait',13),('front',-12),('flank',65),('back',145)]:
            shot(name,yaw,10,resolution,resolution,scale,(offset if yaw>100 else -offset if yaw<30 else flank_x,0,center))
    elif mode=='sprites':
        ground.hide_render=True
        scene.render.film_transparent=True
        scene.cycles.samples=8
        # Keep the same foot anchor as the preview sheet after cropping.
        px=pixel_height/(hero_height*cos(pi/6))
        for i in range(8):
            shot('idle-'+str(i),-90-i*45,30,crop*4,crop*4,crop/px,(0,0,(foot-crop/2)/px/cos(pi/6)))
