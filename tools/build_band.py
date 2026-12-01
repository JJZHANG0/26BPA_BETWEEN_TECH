"""Build the BETWEEN concept, export glTF, and photograph it with studio softboxes.
Run from web/ with Blender 4.3+ in background mode. Dimensions are modeling units.
"""
import bpy
import math
import os
from pathlib import Path
from mathutils import Vector, Quaternion

OUT = Path(__file__).resolve().parents[1] / "dist" / "assets"
OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
PI = math.pi
A, B = 1.73, 1.31
FRONT = -PI / 2
BACK = FRONT + PI

def material(name, color, rough, metal=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    for key, value in (("Base Color", (*color, 1)), ("Roughness", rough), ("Metallic", metal)):
        p.inputs[key].default_value = value
    return m

strap = material("Strap", (.025,.026,.029), .47)
rim = material("Bezel", (.104,.109,.117), .28, .84)
pod = material("Housing", (.025,.027,.031), .33, .65)
glass = material("OpticalGlass", (.009,.016,.02), .16, .45)
groove = material("Gasket", (.007,.008,.009), .34)
etch = material("Etching", (.32,.33,.34), .4, .5)
contact = material("Contact", (.54,.43,.27), .28, .78)
def diffuser(name, color):
    mat = material(name, color, .27)
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = .85
    return mat

led = diffuser("Emitter", (1,.578,.687))
partner_led = diffuser("PartnerEmitter", (.761,.665,.939))
ribmat = material("InnerTexture", (.034,.036,.039), .5)

def mesh(name, verts, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    S.collection.objects.link(obj)
    data.materials.append(mat)
    for face in data.polygons:
        face.use_smooth = True
    return obj

def xyz(t, depth, z):
    n = Vector((math.cos(t)/A, math.sin(t)/B)).normalized()
    return (A*math.cos(t) + n.x*depth, B*math.sin(t) + n.y*depth, z)

def fullness(t):
    return abs(math.sin(t))**5

def thick(t):
    return .092 + .077 * fullness(t)

def half_width(t):
    return .265 + .085 * fullness(t)

def power(x,e):
    return math.copysign(abs(x)**e,x)

def make_strap():
    verts, faces = [], []
    nt, nc = 216, 48
    for i in range(nt):
        t = 2*PI*i/nt
        for j in range(nc):
            a = j*2*PI/nc
            verts.append(xyz(t, thick(t)*power(math.cos(a),.48), half_width(t)*power(math.sin(a),.48)))
            ni, nj = (i+1)%nt,(j+1)%nc
            faces.append((i*nc+j,ni*nc+j,ni*nc+nj,i*nc+nj))
    return mesh("Continuous soft-touch band",verts,faces,strap)

def patch(name, t0, z0, width, height, depth, rise, mat, inside=False, exponent=.64):
    """Conformal, softly beveled capsule on either face of the curved band."""
    rings = [(1,0),(.996,.22),(.978,.65),(.945,.91),(.89,1),(.67,1.02),(.32,1.025),(.03,1.025)]
    verts, faces = [], []
    n = 96
    speed = math.hypot(A*math.sin(t0),B*math.cos(t0))
    for r,(size, elevation) in enumerate(rings):
        for i in range(n):
            a = 2*PI*i/n
            t = t0 + width*.5*size*power(math.cos(a),exponent)/speed
            z = z0 + height*.5*size*power(math.sin(a),exponent)
            d = thick(t)+depth+rise*elevation
            verts.append(xyz(t, -d if inside else d, z))
            if r:
                k = (r-1)*n+i
                j = (r-1)*n+(i+1)%n
                face = (k,j,j+n,k+n)
                faces.append(face[::-1] if inside else face)
    faces.append(tuple(range((len(rings)-1)*n,len(rings)*n))[::(-1 if inside else 1)])
    return mesh(name,verts,faces,mat)

def make_dial(t0, owner, light, legend):
    patch(owner+" isolation seam",t0,0,2.32,.62,-.019,.03,groove,exponent=.57)
    patch(owner+" satin frame",t0,0,2.30,.603,.003,.038,rim,exponent=.57)
    patch(owner+" ceramic face",t0,0,2.255,.558,.032,.026,pod,exponent=.56)
    patch(owner+" diffuser recess",t0,.056,1.68,.095,.056,.006,groove)
    patch(owner+" light",t0,.056,1.62,.062,.062,.008,light)
    # Individual glyphs follow the face curvature at both ends of the oval.
    for i, char in enumerate(legend):
        if char == " ":
            continue
        t = t0 + (i-(len(legend)-1)/2)*.066/A
        curve = bpy.data.curves.new("Dial engraving", "FONT")
        curve.body = char
        curve.size = .066
        curve.align_x = "CENTER"
        curve.align_y = "CENTER"
        obj = bpy.data.objects.new(f"{owner} engraving {i}",curve)
        S.collection.objects.link(obj)
        obj.location = xyz(t,thick(t)+.061,-.11)
        obj.rotation_euler = (PI/2,0,t-FRONT)
        curve.materials.append(etch)
        bpy.context.view_layer.objects.active=obj
        obj.select_set(True)
        bpy.ops.object.convert(target="MESH")
        bpy.ops.object.select_all(action="DESELECT")

make_strap()
make_dial(FRONT, "Self", led, "BETWEEN / ME")
make_dial(BACK, "Partner", partner_led, "BETWEEN / YOU")

# The optical module sits directly behind the electronics on the skin-contact face.
patch("Sensor cradle",FRONT,0,1.43,.51,-.007,.052,pod,True)
patch("Optical island",FRONT,0,1.20,.432,.044,.037,glass,True)
for j,(x,z) in enumerate([(-.21,.09),(.21,.09),(-.21,-.09),(.21,-.09)]):
    patch("Optical rim "+str(j),FRONT+x/A,z,.154,.145,.08,.007,rim,True,1)
    patch("Optical window "+str(j),FRONT+x/A,z,.131,.124,.087,.009,glass,True,1)
    patch("Photodiode "+str(j),FRONT+x/A,z,.053,.05,.096,.001,groove,True,.7)
for x in [-.14,.14]:
    patch("Magnetic contact",FRONT+(.94+x)/A,0,.075,.076,-.003,.011,contact,True,1)

# Molded ridges follow the inside of the strap and merge into one draw call.
verts, faces = [], []
for i in range(96):
    t = .07+i*(PI-.14)/95
    for row in range(15):
        z = (row/14-.5)*.413
        for j in range(8):
            a=2*PI*j/8
            taper = min(1, .13+math.sin(PI*row/14)*4)
            verts.append(xyz(t+.006*math.cos(a)*taper, -thick(t)-.004-.008*math.sin(a)*taper,z))
            if row:
                k = i*120+(row-1)*8+j
                m = i*120+(row-1)*8+(j+1)%8
                faces.append((k,k+8,m+8,m))
mesh("Interior comfort ribs",verts,faces,ribmat)
# Low-profile clasp seam and release button on the narrow side, clear of both dials.
patch("Clasp boundary",0,0,.81,.505,-.014,.020,groove)
patch("Clasp cover",0,0,.79,.48,.004,.014,strap)
patch("Release inset",0,0,.26,.083,.018,.007,pod)

# Real-world glTF scale: one modeling unit represents 20 mm.
assembly = bpy.data.objects.new("BETWEEN Emotional Band", None)
S.collection.objects.link(assembly)
for part in list(S.objects):
    if part.type == "MESH":
        part.parent = assembly
assembly.scale = (.02,) * 3
bpy.ops.export_scene.gltf(filepath=str(OUT/"BETWEEN.glb"), export_format="GLB", export_yup=True, export_cameras=False, export_lights=False)
assembly.scale = (1,) * 3
if os.environ.get("BETWEEN_MODEL_ONLY") == "1":
    raise SystemExit(0)
# Microscopic grain is procedural in the offline material. The runtime mesh uses PBR roughness.
p=strap.node_tree.nodes.get("Principled BSDF")
noise=strap.node_tree.nodes.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value=310
bump=strap.node_tree.nodes.new("ShaderNodeBump")
bump.inputs["Strength"].default_value=.09
bump.inputs["Distance"].default_value=.005
strap.node_tree.links.new(noise.outputs["Fac"],bump.inputs["Height"])
strap.node_tree.links.new(bump.outputs["Normal"],p.inputs["Normal"])

S.render.engine = "CYCLES"
S.cycles.samples = int(os.environ.get("BETWEEN_SAMPLES","32"))
S.cycles.use_denoising = True
S.render.threads_mode = "FIXED"
S.render.threads = 8
S.render.film_transparent = True
S.world = bpy.data.worlds.new("Neutral studio")
S.world.use_nodes=True
S.world.node_tree.nodes["Background"].inputs[0].default_value=(.64,.66,.7,1)
S.world.node_tree.nodes["Background"].inputs[1].default_value=.48
S.render.image_settings.file_format="WEBP"
S.render.image_settings.color_mode="RGBA"
S.render.image_settings.quality=94
S.view_settings.view_transform="AgX"

def softbox(name, loc, power, width, height):
    light=bpy.data.lights.new(name,"AREA")
    light.shape="RECTANGLE"
    light.energy=power
    light.size=width
    light.size_y=height
    obj=bpy.data.objects.new(name,light)
    S.collection.objects.link(obj)
    obj.location=loc
    obj.rotation_euler=(-obj.location).to_track_quat("-Z","Y").to_euler()
softbox("Key",(-3,-4,6),490,6,3)
softbox("Rim",(2.5,3,4.5),570,4,1.4)
softbox("Front strip",(3,-4,1.3),185,3,.7)
softbox("Bounce",(-2,1,-2),65,3,3)
cam=bpy.data.objects.new("Studio camera",bpy.data.cameras.new("Orthographic"))
S.collection.objects.link(cam)
S.camera=cam
cam.data.type="ORTHO"

def shot(name, direction, target, span, roll, w, h):
    cam.location=Vector(target)+Vector(direction)
    q=(-Vector(direction)).to_track_quat("-Z","Y")
    cam.rotation_euler=(q @ Quaternion((0,0,1),math.radians(roll))).to_euler()
    cam.data.ortho_scale=span
    S.render.resolution_x=w
    S.render.resolution_y=h
    S.render.resolution_percentage=int(os.environ.get("BETWEEN_SCALE","100"))
    S.render.filepath=str(OUT/(name+".webp"))
    bpy.ops.render.render(write_still=True)

def finish(white):
    for m,c in [(strap,(.73,.715,.685) if white else (.025,.026,.029)),(pod,(.55,.54,.52) if white else (.025,.027,.031)),(rim,(.63,.61,.58) if white else (.104,.109,.117)),(ribmat,(.63,.62,.60) if white else (.034,.036,.039)),(etch,(.22,.22,.22) if white else (.32,.33,.34))]:
        m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(*c,1)

def dial_shots(suffix, partner=False, mask=False):
    sign = -1 if partner else 1
    prefix = "partner-" if partner else ""
    main = "light-mask" if mask else "band-" + suffix
    detail = "detail-mask" if mask else "detail-" + suffix
    shot(prefix+main,(sign*2.35,-sign*5.8,4.25),(0,0,0),4.03,-30,1250,1020)
    shot(prefix+detail,(sign*1.9,-sign*5,2.25),(0,-sign*1.22,0),2.8,-18,1040,660)

for white in [False,True]:
    finish(white)
    for partner in [False,True]:
        dial_shots("white" if white else "black", partner)
finish(False)
shot("sensor",(1.25,4.4,5.6),(0,-1.02,0),2.90,15,1000,720)

# Each fallback viewpoint sees exactly one outward-facing diffuser.
S.cycles.samples=4
for partner, light in [(False, led), (True, partner_led)]:
    for obj in S.objects:
        if obj.type == "MESH":
            obj.hide_render = obj.data.materials[0] != light
    dial_shots("", partner, mask=True)
