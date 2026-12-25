"""The scooters under the shelter of La Ciotat: an old Italian shape, of no real make. Metres; x: forward, y: to the
left, z: up."""
import math, os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, "..", "port"), os.path.join(HERE, "..", "candou")]
import bpy, bmesh
from mathutils import Matrix, Vector
from matters import Mat, collection, flat, mesh, place, tau
AXLE, BACK, WHEEL = Vector((.62, 0, .215)), Vector((-.6, 0, .215)), .215
STEER = Vector((-.33, 0, 1)).normalized()   # the steering column leans back

def curve(stops, n):
    """`n` rows between the stops, each a row of numbers, along a smooth curve."""
    out = []
    for i in range(n):
        t = i / (n - 1) * (len(stops) - 1); k = min(int(t), len(stops) - 2); f = t - k; p = [stops[max(0, min(len(stops) - 1, k + d))] for d in (-1, 0, 1, 2)]
        out.append([.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3) for a, b, c, d in zip(*p)])
    return out
def oval(w, h, n, power=2.4):
    """A rounded box: 2 is an ellipse, more is squarer."""
    r = lambda c: math.copysign(abs(c) ** (2 / power), c); return [(w * r(math.cos((k + .5) * tau / n)), h * r(math.sin((k + .5) * tau / n))) for k in range(n)]

class Parts:
    """Shapes gathered in one mesh. Those of the handlebar turn with the front wheel."""
    def __init__(self): self.bm, self.mats, self.turned = bmesh.new(), [], None
    def add(self, V, F, m, closed=True):
        if m not in self.mats: self.mats.append(m)
        if self.turned: V = [self.turned @ Vector(p) for p in V]
        vs = [self.bm.verts.new(p) for p in V]; fs = [self.bm.faces.new([vs[k] for k in f]) for f in F]
        for f in fs: f.material_index = self.mats.index(m); f.smooth = True
        if closed: bmesh.ops.recalc_face_normals(self.bm, faces=fs)
    def loft(self, rings, m, ends=True):
        n = len(rings[0]); F = [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(len(rings) - 1) for k in range(n)]
        if ends: F += [tuple(range(n)), tuple(range((len(rings) - 1) * n, len(rings) * n))]
        self.add([p for r in rings for p in r], F, m)
    def pipe(self, line, r, m, n=8):
        """A tube along points. `r`: one radius, or one for each point."""
        line = [Vector(p) for p in line]; r = [r] * len(line) if isinstance(r, (int, float)) else r; rings = []; u = None
        for i, p in enumerate(line):
            w = (line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]).normalized(); u = (u - w * u.dot(w)).normalized() if u else w.orthogonal().normalized(); t = w.cross(u); rings.append([p + r[i] * (math.cos(k * tau / n) * u + math.sin(k * tau / n) * t) for k in range(n)])
        self.loft(rings, m)
    def lathe(self, profile, at, axis, m, n=20, ends=True):
        """`profile`: radius, then place along the axis."""
        w = Vector(axis).normalized(); u = w.orthogonal().normalized(); t = w.cross(u); self.loft([[Vector(at) + w * h + max(r, .0005) * (math.cos(k * tau / n) * u + math.sin(k * tau / n) * t) for k in range(n)] for r, h in profile], m, ends)
    def ball(self, at, size, m, n=10, rows=6): self.loft([[Vector(at) + Vector((size[0] * math.cos(a), size[1] * math.sin(a) * math.cos(k * tau / n), size[2] * math.sin(a) * math.sin(k * tau / n))) for k in range(n)] for a in (.04 + (math.pi - .08) * i / (rows - 1) for i in range(rows))], m)
    def slab(self, at, size, m, tilt=0):
        M = Matrix.Translation(at) @ Matrix.Rotation(tilt, 4, "Y"); self.add([M @ Vector((a * size[0] / 2, b * size[1] / 2, c * size[2] / 2)) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m)

def lacquer(name, c):
    """Paint under varnish, dusty towards the ground."""
    m = Mat(name); geo = place(m); z = m.node("SeparateXYZ", {0: geo}).outputs[2]; dust = m.math("MULTIPLY", m.ramp(z, (.18, .5), (.62, .03)), m.ramp(m.noise(7, 5, .65, co=geo), (.3, .35), (.7, 1.)))
    return m.finish(m.mix(dust, c, "#b8a486"), .28, **{"Coat Weight": .6, "Coat Roughness": .08})
_kit = {}
def kit():
    if not _kit:
        _kit.update(tyre=flat("scoot-tyre", "#1d1c1b", .85), rubber=flat("scoot-rubber", "#262422", .6), chrome=flat("scoot-chrome", "#c9cdd0", .16, Metallic=.85), rim=flat("scoot-rim", "#b9bcbd", .35, Metallic=.45), glass=flat("scoot-lamp", "#c9d2d3", .08), red=flat("scoot-red", "#a5140f", .15), amber=flat("scoot-amber", "#d9780f", .15), slot=flat("scoot-slot", "#141312", .9), dial=flat("scoot-dial", "#ece6d2", .2))
    return _kit
def plate_of(path, top, low):
    """Numbers that no real plate can carry: the letters O and U are never given out."""
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new("RGB", (420, 260), "#f4f4f0"); d = ImageDraw.Draw(im); d.rectangle((0, 0, 44, 260), fill="#1d4fa3"); d.rectangle((376, 0, 420, 260), fill="#1d4fa3"); f = ImageFont.load_default(92)
    for y, t in ((68, top), (186, low)): d.text((210, y), t, "#171717", f, "mm", stroke_width=3, stroke_fill="#171717")
    im.save(path); m = Mat("scoot-plate", "UV"); return m.finish(m.image(path, m.co).outputs[0], .4)

def scooter(x, y, turn, paint, col, seat="#2a2422", steer=.3, lean=.09, extra=None, plate=None, second=None):
    """One scooter on its side stand. `extra`: "case", "helmet" or "basket". `second`: colour of the shield's trim."""
    k = kit(); b = Parts(); leather = flat("scoot-seat" + seat, seat, .5); trim = second or k["chrome"]
    def wheel(at):
        w = WHEEL; ay = (0, 1, 0)
        b.lathe([(w - .062, -.038), (w - .03, -.047), (w - .009, -.036), (w, -.014), (w, .014), (w - .009, .036), (w - .03, .047), (w - .062, .038)], at, ay, k["tyre"], 24, False)
        b.lathe([(.05, -.052), (.066, -.022), (.128, -.016), (.15, -.043), (.158, -.036), (.158, .036), (.15, .043), (.128, .016), (.066, .022), (.05, .052)], at, ay, k["rim"], 18)
        for s in (-1, 1):
            for q in range(6): a = q * tau / 6; b.add([at + Vector((.098 * math.cos(a) + .02 * math.cos(c), s * .0205, .098 * math.sin(a) + .02 * math.sin(c))) for c in (-s * i * tau / 7 for i in range(7))], [tuple(range(7))], k["slot"], False)
    wheel(BACK)
    # The body: a tail that narrows, and a round cowl on each side.
    rows = curve([(.05, .1, .27, .67), (-.03, .145, .265, .735), (-.2, .165, .265, .755), (-.42, .165, .3, .755), (-.62, .145, .37, .74), (-.78, .105, .455, .7), (-.865, .06, .53, .655)], 11)
    b.loft([[(x_, u, (z0 + z1) / 2 + v) for u, v in oval(w, (z1 - z0) / 2, 18, 3)] for x_, w, z0, z1 in rows], paint)
    for s in (-1, 1):
        rings = []
        for i in range(10):
            u = -1 + 2 * i / 9; h = max(0, 1 - abs(u) ** (2.6 if u > 0 else 2)) ** .5 + .03; rings.append([(-.46 + .33 * u, s * .13 + v * .115 * h ** .8, .475 + .03 * (u < 0) * u * u + w * .178 * h) for v, w in oval(1, 1, 14, 2.3)])
        b.loft(rings, paint)
        b.pipe([(-.46 + .3 * u, s * (.13 + .117 * (max(0, 1 - abs(u) ** 2.2) ** .5 + .03) ** .8), .47 + .01 * u * u) for u in (-.96, -.75, -.4, 0, .4, .75, .96)], .006, k["chrome"], 5)
        for q in range(4): b.slab((-.3 - .035 * q, s * .238, .4), (.012, .014, .07 - .006 * q), k["slot"], .35)
    # The floor and its strips of rubber.
    b.loft([[(x_, u, .262 + v) for u, v in oval(w, .02, 14, 4)] for x_, w in ((-.02, .15), (.06, .185), (.2, .195), (.36, .195), (.47, .18))], paint)
    for q in (-.135, -.075, .075, .135): b.loft([[(x_, q + u, .284 + v) for u, v in oval(.014, .006, 6, 3)] for x_ in (.03, .43)], k["rubber"])
    b.loft([[(x_, u, .235 + v) for u, v in oval(.075, .035, 8, 3)] for x_ in (-.35, .4)], k["slot"])
    # The shield that covers the legs: its edges go back, a trim runs round it.
    rows = curve([(.255, .475, .165), (.33, .492, .2), (.45, .482, .216), (.6, .445, .218), (.74, .4, .206), (.85, .365, .172), (.91, .345, .105)], 9); S = [-1 + 2 * i / 8 for i in range(9)]; back = lambda w, s: .085 * (w / .2) ** 2 * s * s
    b.loft([[(x_ - back(w, s), w * s, z) for s in S] + [(x_ - back(w, s) - .02, w * s * .985, z) for s in S[::-1]] for z, x_, w in rows], paint)
    b.pipe([(x_ - back(w, 1) - .01, -w, z) for z, x_, w in rows] + [(x_ - back(w, 1) - .01, w, z) for z, x_, w in rows[::-1]], .009, trim, 5)
    b.loft([[(x_ + u - .005, v, z) for u, v in oval(d, w, 10, 2.4)] for z, x_, d, w in curve([(.43, .485, .012, .02), (.5, .478, .036, .036), (.66, .435, .046, .045), (.82, .38, .05, .05), (.95, .335, .045, .045)], 8)], paint)
    for q in range(3): b.slab((.515 - .012 * q, 0, .56 + .028 * q), (.02, .05, .008), k["slot"], .3)
    # A glovebox behind it, and the lamps that show the turns.
    b.loft([[(x_, u, .7 + v) for u, v in oval(w, h, 12, 4)] for x_, w, h in ((.4, .13, .1), (.31, .13, .1), (.295, .115, .085))], paint)
    for s in (-1, 1): b.ball((.41, s * .145, .8), (.028, .03, .021), k["amber"], 8, 5); b.ball((-.815, s * .105, .63), (.03, .026, .02), k["amber"], 8, 5)
    # The seat, for two, with its strap.
    seat_ = curve([(.09, .035, .735, .012), (.055, .085, .765, .036), (-.08, .128, .785, .046), (-.26, .15, .785, .046), (-.4, .15, .805, .056), (-.58, .14, .81, .055), (-.7, .105, .805, .045), (-.74, .05, .795, .02)], 12)
    b.loft([[(x_, u, z + v) for u, v in oval(w, h, 14, 2.8)] for x_, w, z, h in seat_], leather); b.pipe([(-.33, .152 * math.cos(a), .8 + .055 * math.sin(a)) for a in (i * math.pi / 8 for i in range(9))], .008, k["slot"], 5)
    b.pipe([(-.5, .15, .755), (-.68, .155, .775), (-.83, .12, .795), (-.87, 0, .8), (-.83, -.12, .795), (-.68, -.155, .775), (-.5, -.15, .755)], .0095, k["chrome"], 7)
    # The tail: lamp, plate, flap, exhaust, stand.
    b.ball((-.868, 0, .607), (.035, .052, .036), k["red"], 12, 6); b.lathe([(.058, -.004), (.062, .008), (.05, .012)], (-.868, 0, .607), (1, 0, -.1), k["chrome"], 16)
    b.loft([[(x_ + v * .25, u, z + v * .1) for u, v in oval(w, .02, 8, 3)] for x_, z, w in ((-.8, .5, .07), (-.865, .4, .08), (-.89, .27, .075))], k["rubber"])
    b.pipe([(-.1, -.09, .19), (-.3, -.13, .15), (-.4, -.165, .17)], .018, k["chrome"], 8); b.pipe([(-.38, -.165, .168), (-.41, -.165, .172), (-.6, -.17, .2), (-.8, -.175, .23), (-.83, -.175, .235)], [.025, .05, .055, .05, .03], k["chrome"], 14); b.pipe([(-.82, -.175, .235), (-.875, -.175, .23)], .015, k["slot"], 8)
    b.pipe([(-.04, .1, .24), (.02, .19, .1), (.03, .235, .024)], .011, k["slot"], 6); b.slab((.03, .24, .026), (.06, .035, .008), k["slot"]); b.pipe([(-.25, .06, .2), (-.42, .11, .15)], .01, k["slot"], 6)
    if extra in ("case", "helmet"):
        for s in (-1, 1): b.pipe([(-.7, s * .075, .8), (-.76, s * .075, .845), (-1.03, s * .075, .85)], .009, k["chrome"], 5); b.pipe([(-.98, s * .075, .85), (-.83, s * .06, .66)], .009, k["chrome"], 5)
        for x_ in (-.78, -.9, -1.02): b.pipe([(x_, -.09, .85), (x_, .09, .85)], .008, k["chrome"], 5)
    if extra == "case":
        b.loft([[(-.9 + v, u, z) for u, v in oval(w, d, 20, 5)] for z, w, d in ((.856, .15, .13), (.87, .175, .15), (.98, .2, .17), (.985, .206, .176), (1.005, .206, .176))], k["rubber"]); b.loft([[(-.9 + v, u, z) for u, v in oval(w, d, 20, 5)] for z, w, d in ((1.005, .2, .17), (1.07, .196, .166), (1.105, .182, .152), (1.12, .155, .125), (1.123, .03, .02))], paint)
        b.loft([[(x_, u, .97 + v) for u, v in oval(.14 * f, .06 * f, 10, 3)] for x_, f in ((-.735, 1), (-.705, .92), (-.697, .6))], leather); b.slab((-1.078, 0, .99), (.012, .06, .035), k["chrome"]); b.slab((-1.066, 0, .92), (.012, .24, .03), k["red"], -.1)
    if extra == "helmet":
        at = Vector((-.5, .01, .862)); b.loft([[at + Vector((.135 * r * math.cos(a) * 1.08, .118 * r * math.sin(a), h)) for a in (q * tau / 20 for q in range(20))] for r, h in ((.86, 0), (.98, .05), (1, .09), (.93, .15), (.74, .2), (.45, .232), (.02, .245))], flat("scoot-helmet", "#ece4d0", .22)); b.pipe([at + Vector((.137 * 1.08 * math.cos(a), .12 * math.sin(a), .075)) for a in (q * tau / 16 for q in range(17))], .007, k["rubber"], 5)
        b.loft([[at + Vector((.147 * 1.08 * math.cos(a) * f, .13 * math.sin(a) * f, h)) for a in (-1 + q * .2 for q in range(11))] + [at + Vector((.139 * 1.08 * math.cos(a) * f, .122 * math.sin(a) * f, h)) for a in (1 - q * .2 for q in range(11))] for f, h in ((1, .06), (1, .1), (.95, .145))], k["slot"])
    if plate: b.add([(-.911, .108, .342), (-.911, -.108, .342), (-.885, -.108, .478), (-.885, .108, .478)], [(3, 2, 1, 0)], k["slot"], False)
    # What turns with the handlebar.
    foot = Vector((AXLE.x - .06, 0, WHEEL)); b.turned = Matrix.Translation(foot) @ Matrix.Rotation(steer, 4, STEER) @ Matrix.Translation(-foot); wheel(AXLE)
    rings = []
    for x_, w, r0, r1 in curve([(-8, .02, .25, .252), (4, .062, .2, .258), (45, .08, .17, .268), (95, .084, .16, .272), (140, .08, .165, .268), (172, .062, .195, .26), (186, .02, .25, .254)], 13):
        a = math.radians(x_); rings.append([AXLE + Vector(((r0 + (r1 - r0) * max(0, v) ** .55) * math.cos(a), u, (r0 + (r1 - r0) * max(0, v) ** .55) * math.sin(a))) for u, v in ((w * math.cos(q * math.pi / 8), math.sin(q * math.pi / 8)) for q in range(9))])
    n = 9; b.add([p for r in rings for p in r], [(j * n + q, (j + 1) * n + q, (j + 1) * n + q + 1, j * n + q + 1) for j in range(12) for q in range(n - 1)], paint, False)
    b.pipe([AXLE + Vector((.03, 0, .27)), AXLE + Vector((.1, 0, .262)), AXLE + Vector((.165, 0, .222))], [.004, .009, .004], k["chrome"], 6)
    for s in (-1, 1): b.pipe([AXLE + Vector((0, s * .062, 0)), AXLE + Vector((-.075, s * .066, .06)), AXLE + Vector((-.09, s * .05, .22))], .014, k["rim"], 7); b.lathe([(.022, 0), (.022, .012), (.01, .018)], AXLE + Vector((0, s * .06, 0)), (0, s, 0), k["chrome"], 8)
    b.pipe([AXLE + Vector((-.085, 0, .25)), (.33, 0, .97)], .024, k["slot"], 8)
    b.loft([[(x_, u, z + v) for u, v in oval(w, h, 16, 2.2)] for x_, w, z, h in curve([(.452, .078, 1.0, .078), (.43, .088, 1.0, .086), (.38, .098, 1.0, .08), (.32, .094, .995, .062), (.265, .07, .985, .042), (.235, .03, .98, .018)], 8)], paint)
    b.lathe([(.082, -.012), (.084, .006), (.074, .014)], (.452, 0, 1.0), (1, 0, 0), k["chrome"], 16); b.lathe([(.073, .008), (.066, .018), (.04, .026), (.005, .029)], (.452, 0, 1.0), (1, 0, 0), k["glass"], 16); b.lathe([(.05, -.01), (.05, .008), (.043, .012), (.005, .012)], (.3, 0, 1.045), (-.45, 0, 1), k["dial"], 12)
    for s in (-1, 1):
        b.pipe([(.35, s * .06, 1.0), (.338, s * .13, 1.008), (.322, s * .205, 1.018)], [.042, .03, .021], paint, 10); b.pipe([(.322, s * .2, 1.018), (.318, s * .212, 1.018), (.29, s * .325, 1.014), (.288, s * .333, 1.014)], [.018, .021, .019, .023], k["rubber"], 9); b.pipe([(.35, s * .19, 1.012), (.366, s * .22, 1.01), (.335, s * .345, 1.004)], [.008, .006, .007], k["chrome"], 5)
        b.pipe([(.33, s * .17, 1.02), (.345, s * .215, 1.11), (.345, s * .255, 1.19)], .0055, k["chrome"], 5); b.lathe([(.012, .034), (.045, .024), (.056, .004), (.054, -.004)], (.34, s * .265, 1.22), (1, 0, -.05), k["chrome"], 12); b.lathe([(.05, -.0045), (.004, -.005)], (.34, s * .265, 1.22), (1, 0, -.05), k["glass"], 12)
    if extra == "basket":
        wick = flat("scoot-wicker", "#a87b45", .8); at = Vector((.575, 0, .72)); hoop = lambda f, z: [at + Vector((v * f, u * f, z)) for u, v in oval(.17, .115, 16, 3.2)]
        b.loft([hoop(.8, 0), hoop(.9, .1), hoop(1, .2), hoop(.93, .2), hoop(.76, .02)], wick)
        for z, f in ((.04, .84), (.09, .89), (.14, .94), (.2, .97)): r = hoop(f + .012, z); b.pipe(r + r[:1], .009 if z < .2 else .013, wick, 4)
        for s in (-1, 1): b.pipe([(.41, s * .06, .9), (.5, s * .07, .8)], .007, k["chrome"], 5)
    me = bpy.data.meshes.new("scooter"); b.bm.to_mesh(me); b.bm.free(); [me.materials.append(m) for m in b.mats]; me.set_sharp_from_angle(angle=.75)
    ob = bpy.data.objects.new("scooter", me); obs = [ob]; col.objects.link(ob)
    if plate:
        o = mesh("scooter-plate", [(-.914, .105, .345), (-.914, -.105, .345), (-.888, -.105, .475), (-.888, .105, .475)], [(0, 1, 2, 3)], plate, col); l = o.data.uv_layers.new(); obs.append(o)
        for i, uv in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): l.data[i].uv = uv
    for o in obs: o.matrix_world = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(-lean, 4, "X")
    return obs

def parked(col, folder):
    """The four of the shelter, each with its own habits."""
    for i, (x, y, turn, c, more) in enumerate(((-9.2, 5.2, 2.7, "#2f3338", dict(steer=.42, extra="helmet")), (-9.3, 6.4, 2.6, "#8f979c", dict(steer=-.3, seat="#6b3f26")), (-9.1, 7.7, 2.75, "#a3211c", dict(steer=.45, extra="case")), (-9.3, 12.9, 2.6, "#e3dcc6", dict(steer=.35, extra="basket", seat="#8a5530")))): scooter(x, y, turn, lacquer("scoot" + c, c), col, plate=plate_of(folder + f"plate{i}.png", *(("OB-130", "TU"), ("OU-130", "GA"), ("BO-130", "UL"), ("TO-130", "UT"))[i]), **more)
