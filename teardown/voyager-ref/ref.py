# Workbench turntable stills of NASA's Voyager GLB, for building the procedural teardown against.
import bpy, math, mathutils, sys
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=r"C:\space_web\public\models\voyager-detail.glb")
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
mn=mathutils.Vector((1e9,)*3); mx=-mn
for o in objs:
    for c in o.bound_box:
        w=o.matrix_world@mathutils.Vector(c); mn=mathutils.Vector(map(min,mn,w)); mx=mathutils.Vector(map(max,mx,w))
print("BBOX",tuple(mn),tuple(mx))
sc=bpy.context.scene
sc.render.engine='BLENDER_WORKBENCH'
sc.display.shading.light='STUDIO'; sc.display.shading.color_type='TEXTURE'
sc.display.shading.show_cavity=True
sc.render.resolution_x=900; sc.render.resolution_y=700
sc.world=bpy.data.worlds.new('w'); sc.world.color=(0.85,0.83,0.8)
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
cam.data.lens=40
c=(mn+mx)/2; D=(mx-mn).length*1.25
views={'front':(0,0),'side':(90,0),'back':(180,0),'q1':(45,25),'q2':(135,25),'q3':(225,25),'q4':(315,25),'top':(0,85),'bottom':(0,-85)}
for n,(az,el) in views.items():
    a=math.radians(az); e=math.radians(el)
    # Blender Z-up; glb Y-up imported as Z-up
    cam.location=c+mathutils.Vector((D*math.cos(e)*math.sin(a),-D*math.cos(e)*math.cos(a),D*math.sin(e)))
    cam.rotation_euler=(c-cam.location).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=rf"C:\space_web\teardown-out\ref\{n}.png"
    bpy.ops.render.render(write_still=True)
