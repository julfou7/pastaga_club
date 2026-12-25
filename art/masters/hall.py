"""The hall of the Pastaga Masters. Metres. x: right of the court, y: from the first circle to the far line, z: up.
Everything is the same on both sides of the middle of the court (0, 7.5): the scenery goes round every other mène.
The numbers of the bowl, the boards, the screens and the lamps are also in lib/masters.js: change both."""
import os, sys, math
HERE = os.getcwd(); sys.path[:0] = [HERE, os.path.join(os.path.dirname(HERE), "candou")]
import bpy, numpy as np
from mathutils import Vector
from kit import *
sc = reset()
sc.render.engine = "CYCLES"
bpy.ops.preferences.addon_enable(module="cycles")
p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "OPTIX"; p.get_devices()
for one in p.devices: one.use = one.type == "OPTIX"
sc.cycles.device = "GPU"; sc.cycles.use_denoising = True
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"; sc.view_settings.exposure = 0
w_ = bpy.data.worlds.new("dark"); sc.world = w_; w_.use_nodes = True
back_ = w_.node_tree.nodes.get("Background") or w_.node_tree.nodes.new("ShaderNodeBackground"); back_.inputs[0].default_value = (.010, .016, .022, 1); back_.inputs[1].default_value = 1
if not back_.outputs[0].links: w_.node_tree.links.new(back_.outputs[0], w_.node_tree.nodes.new("ShaderNodeOutputWorld").inputs[0])

# The bowl: rows that follow a rectangle with round corners, further out each time.
C, A, B = 7.5, 5.9, 12.0
LOW = dict(first=1.1, depth=.82, base=.6, rise=.42, rows=10, short=3)   # `short`: rows at the ends, under the screen
HIGH = dict(first=11.2, depth=.85, base=6.3, rise=.52, rows=8, short=8)
def ring(o, n=8):
    """Points of the rounded rectangle at the distance `o`, with their outward way. Straight, corner, straight..."""
    pts = []
    for cx, cy, a0 in ((A, B, 0), (-A, B, 90), (-A, -B, 180), (A, -B, 270)):
        for i in range(n + 1):
            t = math.radians(a0 + 90 * i / n); pts.append((cx + o * math.cos(t), C + cy + o * math.sin(t), math.cos(t), math.sin(t)))
    return pts
def sweep(name, profile, mat, ends=True, n=8):
    """`profile`: (distance, height) points. Without `ends`, open across the two ends, for the screens."""
    m = 4 * (n + 1); v, f = [], []
    for o, h in profile: v += [(x, y, h) for x, y, *_ in ring(o, n)]
    for j in range(len(profile) - 1):
        for i in range(m):
            k = (i + 1) % m
            if not ends and i in (n, 3 * n + 2): continue
            f.append(((j + 1) * m + i, (j + 1) * m + k, j * m + k, j * m + i))
    return mesh(name, v, f, mat)

def flat(name, color, rough=.8, metal=0, spec=.3):
    return Mat(name).finish(color, rough, Metallic=metal, **{"Specular IOR Level": spec})
def glow(name, path, power):
    m = Mat(name, "UV"); t = m.image(os.path.join(HERE, "tex", path), m.co); e = m.node("Emission", {"Color": t.outputs[0], "Strength": power}); m.L.new(e.outputs[0], m.out.inputs[0]); return m.m
black, dark, rail = flat("black", "#0b0f12"), flat("dark", "#1a2429"), flat("rail", "#8b979b", .4)
concrete = Mat("concrete"); concrete = concrete.finish(concrete.mix(concrete.noise(1.7), "#39474c", "#4a585c"), .85)
seat = flat("seat", "#0d5660", .6); wood = flat("wood", "#5a3a22", .5); hide = flat("hide", "#d9d2c1", .7); brass = flat("brass", "#b98f3a", .35); cream = flat("cream", "#efe6cf", .6); yellow = flat("yellow", "#e8c22e", .6); gold = flat("gold", "#d9a521", .35)
leaf = Mat("leaf"); leaf = leaf.finish(leaf.mix(leaf.noise(14), "#1d4a22", "#4d8a35"), .7)

# Floor: a bright hard court, darker around the gravel, with a thin line between them.
def floor_mat(name, a, b):
    m = Mat(name); return m.finish(m.mix(m.ramp(m.noise(.9, 5), (.35, 0.), (.7, 1.)), a, b), .55, **{"Specular IOR Level": 0})
def slab(name, x0, x1, y0, y1, z, mat): return mesh(name, [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], mat)
slab("floor-out", -13, 13, -5.5, 20.5, 0, floor_mat("outer", "#0f8f98", "#0c858f"))
slab("floor-line", -4.36, 4.36, -2.96, 17.96, .001, flat("line", "#efe9d6", .6, 0, 0))
slab("floor-in", -4.3, 4.3, -2.9, 17.9, .002, floor_mat("inner", "#0b4a52", "#0a434b"))
# Pale gravel, spread and rolled for the event: a few rake marks, nothing dirty.
m = Mat("gravel"); big = m.noise(.55, 4); fine = m.noise(38, 8, .7); rake = m.node("TexWave", {"Vector": m.co, "Scale": .9, "Distortion": 5., "Detail": 3.}).outputs[1]
c = m.mix(m.ramp(big, (.3, 0.), (.72, 1.)), "#c0a67c", "#d6bf95"); c = m.mix(m.ramp(fine, (.3, .35), (.7, 0.)), c, "#93795a"); c = m.mix(m.math("MULTIPLY", rake, .04), c, "#ead9b6")
gravel = m.finish(c, .95, m.bump(fine, .012, .7), **{"Specular IOR Level": 0})
slab("earth", -2.7, 2.7, -1.2, 16.2, .003, gravel)
for x in (-2, 2): slab("earth-line", x - .009, x + .009, 0, 15, .006, cream)
for y in (0, 15): slab("earth-line", -2, 2, y - .009, y + .009, .006, cream)
for x in (-2.76, 2.76): box(x, C, .06, .1, 17.64, .13, dark).name = "decor-kerb"; box(x, C, .128, .07, 17.6, .012, cream, bevel=0).name = "decor-kerb"
for y in (-1.26, 16.26): box(0, y, .06, 5.42, .1, .13, dark).name = "decor-kerb"; box(0, y, .128, 5.4, .07, .012, cream, bevel=0).name = "decor-kerb"

# LED boards at the edge of the floor. Their lit face is drawn by the game: the `lit` objects only give their light here.
def lit(name, pts, z0, z1, mat, times=1):
    v = [(x, y, z) for x, y in pts for z in (z0, z1)]; n = len(pts) - 1; ob = mesh(name, v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], mat)
    l = ob.data.uv_layers.new()
    for i in range(n):
        for k, (u, h) in enumerate(((i, 0), (i + 1, 0), (i + 1, 1), (i, 1))): l.data[4 * i + k].uv = (times - u / n * times, h)
    return ob
led, big_, ribbon = glow("led", "led.png", 3.2), glow("screen", "screen.png", 3.6), glow("ribbon", "ribbon.png", 1.6)
for s in (-1, 1):
    lit("lit-side", [(s * 5.88, C - s * 11.6), (s * 5.88, C + s * 11.6)], .06, .86, led, 2)
    lit("lit-end", [(s * 5.5, C + s * 11.98), (-s * 5.5, C + s * 11.98)], .06, .86, led)
    box(s * 6.0, C, .46, .2, 23.24, .88, black).name = "stand-board"; box(0, C + s * 12.1, .46, 11.04, .2, .88, black).name = "stand-board"
    box(s * 6.0, C, .905, .24, 23.24, .012, rail, bevel=0).name = "stand-board"; box(0, C + s * 12.1, .905, 11.04, .24, .012, rail, bevel=0).name = "stand-board"

def tier(t, name):
    for k in range(t["rows"]):
        o, h = t["first"] + k * t["depth"], t["base"] + k * t["rise"]; low = h - t["rise"] if k else (0 if t is LOW else h); full = k < t["short"]
        sweep(name, [(o - .41, low), (o - .41, h), (o + t["depth"] - .41, h)], concrete, full)
        sweep(name, [(o - .13, h + .30), (o - .13, h + .42), (o + .26, h + .42), (o + .33, h + .80), (o + .36, h + .80), (o + .36, h + .3)], seat, full)
tier(LOW, "stand"); tier(HIGH, "up")
sweep("stand-parapet", [(.32, 0), (.32, 1.0), (.40, 1.0), (.40, .6), (.7, .6)], dark)
last = LOW["first"] + 9 * LOW["depth"] + .41
sweep("stand-back", [(last, 4.38), (10.5, 4.38), (10.5, 5.3)], black, False)
sweep("up-front", [(10.7, 5.3), (10.42, 5.3), (10.42, 6.35), (10.8, 6.35), (10.8, 6.3)], black)
top_ = HIGH["first"] + 8 * HIGH["depth"] - .41; sweep("up-back", [(top_, 9.9), (top_, 15.5)], black)
r = ring(10.38, 8); lit("lit-ribbon", [(x, y) for x, y, *_ in r + r[:1]][::-1], 5.5, 6.1, ribbon, 12)

# The giant screens, above the short ends, a little curved.
SCREEN = dict(half=5.75, y=C + B + 3.8, low=2.95, high=6.1, bend=.5)
def screen_pts(s, back=0, n=16):
    return [(s * SCREEN["half"] * t, C + s * (SCREEN["y"] - C + back - SCREEN["bend"] * t * t)) for t in np.linspace(1, -1, n + 1)]
for s in (-1, 1):
    lit("lit-screen", screen_pts(s), SCREEN["low"], SCREEN["high"], big_)
    q = screen_pts(s, .04); v = [(x, y + s * d, z) for x, y in q for z, d in ((SCREEN["low"] - .1, 0), (SCREEN["high"] + .1, 0), (SCREEN["high"] + .1, .35), (SCREEN["low"] - .1, .35))]
    mesh("stand-screen", v, [(4 * i + k, 4 * i + 4 + k, 4 * i + 4 + (k + 1) % 4, 4 * i + (k + 1) % 4) for i in range(16) for k in range(4)], black)
    y = C + s * (B + 3.2); box(0, y + s * .4, 1.5, 11.8, .1, 3.0, black).name = "stand-wall"
    for x in (-5.86, 5.86): box(x, y + s * 3.6, 2.75, .1, 7.2, 5.5, black).name = "stand-wall"

# Roof: box trusses, with their lamps.
def pipe(name, segs, r, mat, n=5):
    v, f = [], []
    for a, b in segs:
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); k = len(v)
        for q in (a, b): v += [q + (u * math.cos(tau * i / n) + w * math.sin(tau * i / n)) * r for i in range(n)]
        f += [(k + i, k + (i + 1) % n, k + n + (i + 1) % n, k + n + i) for i in range(n)]
    return mesh(name, v, f, mat)
TOP, S = 10.2, .3
def truss(a, b):
    a, b = Vector(a), Vector(b); L = (b - a).length; d = (b - a) / L; side = d.cross(Vector((0, 0, 1))); n = round(L / .9); web = []
    cs = [side * sx * S + Vector((0, 0, sz * S)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(n):
        p0, p1 = a + d * (L * i / n), a + d * (L * (i + 1) / n)
        for k in range(4): x, y = cs[k], cs[(k + 1) % 4]; web += [(p0 + x, p0 + y), (p0 + (x if i % 2 else y), p1 + (y if i % 2 else x))]
    pipe("truss", [(a + c, b + c) for c in cs], .035, rail); pipe("truss", web, .016, rail, 4)
for x in (-4.8, 4.8): truss((x, -6.5, TOP), (x, 21.5, TOP))
for y in (-4.5, 1.5, 7.5, 13.5, 19.5): truss((-9, y, TOP), (9, y, TOP))
# Lamps. The game shows their lit face, their halo and a few of their beams.
LAMPS = [(x, y) for x in (-4.8, 4.8) for y in (-3, 0, 3, 6, 9, 12, 15, 18)]
for x, y in LAMPS:
    way = (Vector((x * .12, C + (y - C) * .82, 0)) - Vector((x, y, TOP - .75))).normalized()
    ob = lathe([(.05, .22), (.14, .16), (.17, -.12), (.18, -.2)], x, y, TOP - .62, black, n=10); ob.name = "truss-lamp"; ob.rotation_euler = (-way).to_track_quat("Z", "Y").to_euler()
    l = bpy.data.lights.new("lamp", "SPOT"); l.energy = 3600; l.color = (1, .955, .87); l.spot_size, l.spot_blend, l.shadow_soft_size = math.radians(50), .7, .16
    o = link(bpy.data.objects.new("lamp", l)); o.location = Vector((x, y, TOP - .75)) + way * .35; o.rotation_euler = way.to_track_quat("-Z", "Y").to_euler()
# The stands keep a breath of cold light, or nobody would be seen.
def wash(at, way, power):
    l = bpy.data.lights.new("wash", "AREA"); l.energy = power; l.color = (.45, .86, 1); l.size = 3; o = link(bpy.data.objects.new("wash", l)); o.location = at; o.rotation_euler = Vector(way).to_track_quat("-Z", "Y").to_euler()
for s in (-1, 1):
    for y in (-3, C, 18): wash((s * 3, y, 9.4), (s * 8, 0, -6.2), 420)
    wash((0, C + s * 7, 9.4), (0, s * 8, -5.4), 380)

# Around the court: referee chair, benches, plants, television cameras, the trophies. Sober, and out of the way.
def dec(*obs):
    for o in obs: o.name = "decor-" + o.name
def chair(x, y, s):
    for dx in (-.32, .32):
        for dy in (-.3, .3): dec(pipe("leg", [((x + dx * 1.25, y + dy * 1.25, 0), (x + dx * .8, y + dy * .8, 1.42))], .025, cream, 8))
    for h in (.35, .7, 1.05): dec(box(x + s * (.40 - h * .07), y, h, .1, .62, .035, wood))
    dec(box(x, y, 1.45, .56, .54, .06, wood), box(x - s * .27, y, 1.85, .05, .54, .75, wood), box(x, y - .27, 1.68, .5, .05, .05, wood), box(x, y + .27, 1.68, .5, .05, .05, wood))
def bench(x, y):
    # A long upholstered seat on a dark base, with a thin line of brass.
    dec(box(x, y, .15, .5, 2.3, .22, black), box(x, y, .275, .54, 2.34, .025, brass, bevel=0), box(x + math.copysign(.24, x), y, .66, .13, 2.34, .5, hide, bevel=.04))
    for dy in (-.76, 0, .76): dec(box(x - math.copysign(.03, x), y + dy, .37, .5, .74, .16, hide, bevel=.04))
    dec(box(x - math.copysign(.02, x), y + .75, .5, .34, .6, .07, cream), box(x, y - 1.55, .16, .42, .3, .32, cream))
rnd = np.random.default_rng(3)
def plant(x, y):
    dec(box(x, y, .24, .42, .42, .48, dark)); v, f = [], []
    for i in range(46):
        a, up, L = rnd.random() * tau, .35 + 1.0 * rnd.random(), .38 + .4 * rnd.random(); d = Vector((math.cos(a) * math.cos(up), math.sin(a) * math.cos(up), math.sin(up))); s_ = Vector((-math.sin(a), math.cos(a), 0)) * (.035 + .03 * rnd.random()); b = Vector((x, y, .47)); k = len(v)
        v += [b, b + d * L * .5 + s_, b + d * L - Vector((0, 0, L * .28)), b + d * L * .5 - s_]; f.append((k, k + 1, k + 2, k + 3))
    dec(mesh("plant", v, f, leaf))
def tv(x, y, way):
    cs, sn, q = math.cos(way), math.sin(way), way - math.pi / 2
    for i in range(3): a = way + tau * i / 3; dec(pipe("leg", [((x, y, 1.05), (x + .45 * math.cos(a), y + .45 * math.sin(a), .02))], .022, dark, 6))
    dec(box(x, y, 1.32, .26, .62, .3, dark, rz=q), box(x + .42 * cs, y + .42 * sn, 1.32, .2, .3, .2, black, rz=q), box(x - .2 * cs, y - .2 * sn, 1.54, .2, .22, .13, black, rz=q))
def cup(x, y):
    dec(box(x, y, .5, .5, .5, 1.0, cream), box(x, y, .04, .62, .62, .08, dark), lathe([(.12, 0), (.12, .03), (.03, .08), (.03, .2), (.10, .3)], x, y, 1.0, gold, n=16))
    dec(lathe([(.13 * math.sin(math.pi * i / 10) + .001, .13 - .13 * math.cos(math.pi * i / 10)) for i in range(11)], x, y, 1.28, gold, n=18))
for s in (-1, 1):
    at = lambda x, y: (s * x, C + s * y)
    chair(*at(-4.75, 0), s); bench(*at(4.95, -3.6)); bench(*at(4.95, 3.6)); cup(*at(4.95, 7.4))
    for q in ((4.95, 0), (4.95, .5), (-5.2, 10.9), (5.2, 10.9), (4.7, 11.1), (-4.7, 11.1)): plant(*at(*q))
    x, y = at(-3.9, 10.7); tv(x, y, math.atan2(C - y, -x))

def faces():
    """The lit face of the lamps, only for the pictures: the spots already do their light."""
    m = Mat("face"); e = m.node("Emission", {"Strength": 40.}); m.L.new(e.outputs[0], m.out.inputs[0])
    for x, y in LAMPS: lathe([(.16, 0), (.16, .02)], x, y, TOP - .86, m.m, n=12).name = "lit-lamp"
def camera(x, y, z, yaw, pitch, fov, wide=False):
    c = bpy.data.cameras.new("eye"); o = link(bpy.data.objects.new("eye", c)); o.location = (x, y, z); o.rotation_euler = (math.pi / 2 - pitch, 0, -yaw); c.sensor_fit = "HORIZONTAL" if wide else "VERTICAL"; c.angle = math.radians(fov); sc.camera = o; return o
def render(path, w, h, spp):
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100; sc.cycles.samples = spp; sc.render.image_settings.file_format = "PNG"; sc.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
