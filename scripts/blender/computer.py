"""The computer Sid took apart when he was ten. Rendered as a scroll sequence.

    Blender -b -P scripts/blender/computer.py -- <outdir> <first> <last> [width] [samples]

Frame 0 is the closed computer, frame 39 is fully apart. Transparent background, so the page colour shows through.
"""
import bpy, math, sys
from mathutils import Vector
argv = sys.argv[sys.argv.index("--")+1:]
OUT, F0, F1 = argv[0], int(argv[1]), int(argv[2])
W = int(argv[3]) if len(argv) > 3 else 1200
SPP = int(argv[4]) if len(argv) > 4 else 48
N = 39

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def srgb(h):
    c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c] + [1]
def mat(name, hexc, rough=.5, metal=0, emit=0, bump=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes; b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(hexc); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit: b.inputs["Emission Color"].default_value = srgb(hexc); b.inputs["Emission Strength"].default_value = emit
    if bump:
        t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = 220
        u = n.new("ShaderNodeBump"); u.inputs["Strength"].default_value = bump
        m.node_tree.links.new(t.outputs[0], u.inputs["Height"]); m.node_tree.links.new(u.outputs[0], b.inputs["Normal"])
    return m
BEIGE = mat("beige", "D9CDB4", .55, bump=.05); BEIGE2 = mat("beige2", "B9AB90", .6); DARK = mat("dark", "1B1416", .5)
STEEL = mat("steel", "B8BCC6", .32, .9); STEEL2 = mat("steel2", "7E828E", .4, .9)
OX = mat("ox", "5A1419", .5); BLUE = mat("blue", "93A7DD", .45); AMBER = mat("amber", "F0AE4E", .4, emit=.25); AMBERLIT = mat("amberlit", "F5B04C", .4, emit=6)
GOLD = mat("gold", "D9A441", .25, .9); CREAM = mat("cream", "EFE9DC", .6); SCREEN = mat("screen", "8FA5E6", .3, emit=1.6); BLACK = mat("black", "0C0A0B", .35)

def box(name, size, loc, m, parent=None, bevel=.02, seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = min(bevel, min(size)*.45); b.segments = seg; b.limit_method = "ANGLE"
        for p in o.data.polygons: p.use_smooth = True
        o.modifiers.new("w", "WEIGHTED_NORMAL")
    o.data.materials.append(m); o.parent = parent; return o
def cyl(name, r, d, loc, m, parent=None, rot=(0,0,0), v=48, bevel=.01):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=loc, rotation=rot, vertices=v); o = bpy.context.object; o.name = name
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 2; b.limit_method = "ANGLE"
    for p in o.data.polygons: p.use_smooth = True
    o.modifiers.new("w", "WEIGHTED_NORMAL"); o.data.materials.append(m); o.parent = parent; return o
def torus(name, R, r, loc, m, parent=None, rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=64, minor_segments=12)
    o = bpy.context.object; o.name = name
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m); o.parent = parent; return o
def cut(o, size, loc, bevel=0):
    c = box("cut", size, loc, DARK, bevel=bevel); c.hide_render = True; c.hide_viewport = True
    m = o.modifiers.new("cut", "BOOLEAN"); m.object = c; m.operation = "DIFFERENCE"; m.solver = "EXACT"
    # cut first, then bevel
    for _ in range(len(o.modifiers)-1): bpy.ops.object.modifier_move_up({"object": o}, modifier="cut") if False else None
    o.modifiers.move(len(o.modifiers)-1, 0); c.parent = o.parent; return c
def part(name):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); return e
RX = (math.pi/2, 0, 0); RY = (0, math.pi/2, 0)

# ---- desktop case: x width 4.2, y depth 3.6 (front = -y), z height 1.15 -------------------------------------------
P = {}
p = P["base"] = part("base")
box("floor", (4.1,3.5,.07), (0,0,.1), STEEL2, p); 
for sx in (-1,1): box("wall", (.05,3.5,.42), (sx*2.03,0,.3), STEEL2, p, .01)
box("back", (4.1,.05,1.0), (0,1.74,.6), STEEL2, p, .01)
for x in (-1.6,1.6):
    for y in (-1.4,1.4): cyl("foot", .13,.08,(x,y,.03), DARK, p)

p = P["lid"] = part("lid")
box("lid", (4.24,3.64,.07), (0,0,1.18), BEIGE, p, .03)
for sx in (-1,1): box("side", (.06,3.64,1.08), (sx*2.09,0,.63), BEIGE, p, .02)
for i in range(9): box("vent", (.9,.045,.03), (1.1,.4+i*.12,1.21), BEIGE2, p, .01)

p = P["front"] = part("front")
f = box("face", (4.24,.16,1.12), (0,-1.86,.64), BEIGE, p, .05)
box("groove", (4.26,.17,.03), (0,-1.862,.36), BEIGE2, p, 0)
box("bay1", (1.5,.06,.36), (1.05,-1.94,.88), BEIGE2, p, .02); box("bay1in", (1.38,.05,.24), (1.05,-1.962,.9), BEIGE, p, .02)
box("slot", (1.1,.03,.05), (1.05,-1.985,.9), BLACK, p, .01); box("eject", (.14,.05,.07), (1.62,-1.985,.8), CREAM, p, .01)
box("bay2", (1.5,.06,.16), (1.05,-1.94,.53), BEIGE2, p, .02); box("slot2", (1.2,.03,.05), (1.05,-1.975,.53), BLACK, p, .01)
cyl("power", .13,.1,(-1.68,-1.96,.62), CREAM, p, RX, bevel=.02); torus("ring", .165,.02,(-1.68,-1.945,.62), BEIGE2, p, RX)
cyl("led", .035,.06,(-1.35,-1.95,.62), AMBERLIT, p, RX, 24)
for i in range(7): box("fv", (.62,.03,.03), (-.55,-1.945,.5+i*.07), DARK, p, .005)

p = P["board"] = part("board")
box("pcb", (2.45,2.7,.05), (-.72,.2,.24), OX, p, .015)
box("cpuS", (.62,.62,.07), (-1.0,.55,.3), CREAM, p, .015); 
for i in range(4): box("slotP", (.09,1.15,.12), (-.05+i*.15 if False else .02+i*.16,.85,.32), CREAM if i%2 else DARK, p, .01)
for i in range(3): box("ramS", (1.3,.08,.09), (-1.05,-.32-i*.2,.31), DARK, p, .01)
import random; random.seed(7)
for i in range(16): cyl("cap", .05,.17,(-1.8+random.random()*.35, -.9+i*.15,.35), BLUE if i%3 else AMBER, p, v=20)
for i in range(14): box("chip", (.18+random.random()*.14,.13+random.random()*.12,.06), (-1.45+(i%7)*.29, -.98+(i//7)*.18-(.0), .29), BLACK, p, .008)
box("bridge", (.42,.42,.1), (.2,-.5,.31), BLACK, p, .01)
for x in (-1.88,.42):
    for y in (-1.05,1.45): cyl("screwhole", .05,.02,(x,y,.275), GOLD, p, v=20)

p = P["cpu"] = part("cpu")
box("cpu", (.5,.5,.06), (-1.0,.55,.36), STEEL, p, .012)
for i in range(9): box("fin", (.58,.028,.34), (-1.0,.55-.26+i*.065,.58), STEEL, p, .004)
box("finb", (.6,.6,.06), (-1.0,.55,.42), STEEL, p, .01)

p = P["fan"] = part("fan")
torus("fr", .27,.035,(-1.0,.55,.84), BLACK, p); cyl("hub", .09,.12,(-1.0,.55,.84), BLUE, p)
for i in range(7):
    a = i*2*math.pi/7; b = box("blade", (.19,.12,.012), (-1.0+math.cos(a)*.16,.55+math.sin(a)*.16,.84), BLUE, p, .004); b.rotation_euler = (.55,0,a)
for sx in (-1,1):
    for sy in (-1,1): box("fc", (.1,.1,.12), (-1.0+sx*.25,.55+sy*.25,.84), BLACK, p, .02)

p = P["ram"] = part("ram")
for k in range(3):
    y = -.32-k*.2; box("stick", (1.2,.03,.34), (-1.05,y,.52), OX if k else BLUE, p, .008)
    for i in range(6): box("rc", (.13,.05,.17), (-1.05-.47+i*.19,y,.54), BLACK, p, .006)
    box("pins", (1.12,.034,.05), (-1.05,y,.36), GOLD, p, .004)

p = P["psu"] = part("psu")
box("psu", (1.15,1.25,.82), (1.4,1.05,.58), STEEL, p, .03); torus("pf", .3,.018,(1.4,1.05,1.0), STEEL2, p)
for i in range(3): torus("pf", .08+i*.075,.012,(1.4,1.05,1.0), STEEL2, p)
box("label", (.8,.012,.4), (1.4,.42,.6), CREAM, p, .002); box("label2", (.8,.016,.1), (1.4,.42,.72), AMBER, p, .002)

p = P["disk"] = part("disk")
box("hd", (1.05,1.35,.26), (1.3,-1.0,.36), STEEL2, p, .03); cyl("plat", .46,.03,(1.3,-1.0,.505), STEEL, p, v=96, bevel=.004); cyl("spin", .11,.06,(1.3,-1.0,.53), BLUE, p)
arm = box("arm", (.5,.07,.03), (1.52,-.68,.54), GOLD, p, .01); arm.rotation_euler = (0,0,.9)

p = P["floppy"] = part("floppy")
box("fd", (1.15,1.3,.28), (1.3,-1.0,.86), STEEL, p, .03); box("fdtop", (.7,.8,.02), (1.3,-.9,1.005), STEEL2, p, .01)
d = box("disc", (.86,.86,.035), (1.3,-1.25,.9), OX, p, .015); box("shut", (.42,.28,.045), (1.3,-1.52,.9), STEEL, p, .006); box("dl", (.66,.4,.041), (1.3,-1.06,.9), CREAM, p, .006); box("dl2", (.66,.07,.045), (1.3,-.92,.9), AMBER, p, .003)

# ---- monitor ---------------------------------------------------------------------------------------------------
p = P["foot"] = part("foot")
cyl("sb", .95,.12,(0,.1,1.28), BEIGE, p, v=96, bevel=.03); cyl("sn", .5,.16,(0,.1,1.4), BEIGE2, p, v=64, bevel=.02)
p = P["shell"] = part("shell")
s = box("shell", (2.7,1.1,2.25), (0,.42,2.62), BEIGE, p, .14, 5); s2 = box("shell2", (2.05,1.0,1.65), (0,1.32,2.6), BEIGE, p, .2, 5)
for i in range(8): box("sv", (1.4,.05,.03), (0,.45+i*.09,3.75), BEIGE2, p, .01)
p = P["tube"] = part("tube")
bpy.ops.mesh.primitive_cone_add(radius1=1.12, radius2=.26, depth=1.05, location=(0,.62,2.68), rotation=(-math.pi/2,0,0), vertices=4)
c = bpy.context.object; c.data.materials.append(DARK); c.parent = p; c.rotation_euler = (-math.pi/2, math.pi/4, 0); bv = c.modifiers.new("b","BEVEL"); bv.width=.12; bv.segments=5
for q in c.data.polygons: q.use_smooth = True
torus("yoke", .36,.12,(0,1.05,2.68), GOLD, p, RX); cyl("neck", .15,.75,(0,1.5,2.68), CREAM, p, RX)
p = P["glass"] = part("glass")
g = box("glass", (2.1,.14,1.6), (0,-.17,2.7), SCREEN, p, .07, 5)
p = P["bezel"] = part("bezel")
b = box("bezel", (2.8,.3,2.35), (0,-.24,2.62), BEIGE, p, .1, 4); cut(b, (2.06,.6,1.54), (0,-.24,2.72))
for i in range(3): cyl("knob", .05,.06,(.62+i*.2,-.41,1.66), BEIGE2, p, RX, 24)
cyl("mled", .03,.05,(1.2,-.4,1.66), AMBERLIT, p, RX, 20); box("badge", (.42,.03,.09), (-1.0,-.4,1.66), OX, p, .008)

# keyboard
p = P["keys"] = part("keys"); kb = part("kb"); kb.parent = p
box("kbase", (3.4,1.15,.14), (0,-3.0,.08), BEIGE, p, .05)
P["caps"] = part("caps")
for r in range(5):
    x = -1.55
    while x < 1.5:
        w = .2; 
        if r == 0 and abs(x+.55) < .01: w = 1.1
        if x + w > 1.62: break
        special = (r == 4 and x < -1.5) or (r == 2 and x > 1.35)
        k = box("k", (w-.03,.17,.1), (x+w/2,-3.42+r*.205,.2), AMBER if special else (BEIGE2 if (x<-1.4 or x>1.3) else CREAM), P["caps"], .025, 2)
        x += w

# ---- explode: (part, offset, rotation in degrees, start, end) -----------------------------------------------------
MOVES = {
 "base": ((0,0,-1.25), (0,0,0), .10,.75),
 "lid": ((-3.5,1.0,2.35), (0,-20,10), .02,.50),
 "front": ((-.1,-1.9,-1.05), (10,0,0), .08,.58),
 "board":  ((-.55,0,-.45), (0,0,0), .22,.80),
 "cpu": ((-2.55,-.5,.15), (16,-10,14), .34,.88),
 "fan": ((-3.0,-.7,1.15), (38,-10,0), .32,.90),
 "ram": ((-2.5,-1.5,-1.0), (0,12,-10), .36,.92),
 "psu": ((2.75,.6,1.75), (10,8,-14), .24,.80),
 "disk": ((2.75,-.7,-1.0), (14,-6,12), .30,.86),
 "floppy": ((2.95,-1.0,.45), (16,-8,16), .28,.84),
 "foot":   ((0,.1,.75), (0,0,0), .12,.62),
 "shell": ((.75,1.9,1.9), (-8,0,8), .06,.60),
 "tube": ((.35,.4,1.95), (0,0,0), .14,.66),
 "glass": ((.0,-1.0,1.75), (0,0,0), .16,.70),
 "bezel": ((-.55,-2.05,1.0), (0,0,-5), .10,.64),
 "keys": ((.25,-.9,-1.72), (26,0,3), .10,.62),
 "caps": ((.25,-.95,-1.28), (26,0,3), .18,.74),
}
CENT = {}
bpy.context.view_layer.update()
for n, e in P.items():
    pts = [ch.matrix_world.translation.copy() for ch in e.children if not ch.name.startswith("cut")]
    CENT[n] = sum(pts, Vector())/max(1, len(pts))
def ease(t): t = max(0, min(1, t)); return t*t*t*(t*(6*t-15)+10)
root = part("root")
for e in P.values(): e.parent = root
def pose(f):
    t = f/N
    from mathutils import Matrix, Euler
    for n, e in P.items():
        off, rot, a, b = MOVES[n]; k = ease((t-a)/(b-a)); c = CENT[n]
        R = Euler([math.radians(v)*k for v in rot]).to_matrix().to_4x4()
        e.matrix_basis = Matrix.Translation(Vector(off)*k + c) @ R @ Matrix.Translation(-c)
    root.rotation_euler = (0, 0, math.radians(-27 + 20*ease(t)))
    root.scale = [1.2 - .37*ease(t/.7)]*3
    root.location = (0, 0, .22*ease(t/.7))
    SCREEN.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 1.15*(1-ease((t-.05)/.18)) + .12

# ---- light + camera ------------------------------------------------------------------------------------------------
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = srgb("C9D3EE"); w.node_tree.nodes["Background"].inputs[1].default_value = .55
def area(loc, size, power, col, target=(0,0,1.5)):
    l = bpy.data.lights.new("a", "AREA"); l.size = size; l.energy = power; l.color = srgb(col)[:3]
    o = bpy.data.objects.new("a", l); o.location = loc; o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); sc.collection.objects.link(o)
area((-6,-6,8), 4, 900, "FFF3E0"); area((7,-3,4), 5, 330, "B9C8F5"); area((2,8,6), 4, 620, "F5C27A")
cam = bpy.data.cameras.new("c"); cam.lens = 62; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0,-17.5,6.2); co.rotation_euler = (Vector((0,-.2,1.12))-co.location).to_track_quat("-Z","Y").to_euler()
sc.render.engine = "CYCLES"; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5
try:
    pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "METAL"; pr.get_devices()
    for d in pr.devices: d.use = True
    sc.cycles.device = "GPU"
except Exception as ex: print("CPU render", ex)
sc.render.film_transparent = True; sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.resolution_x = W; sc.render.resolution_y = int(W*.94); sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
sc.render.use_persistent_data = True
step = int(argv[5]) if len(argv) > 5 else 1
for f in range(F0, F1+1, step):
    pose(f); sc.render.filepath = f"{OUT}/{f:03d}.png"; bpy.ops.render.render(write_still=True)
