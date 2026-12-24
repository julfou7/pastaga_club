"""What people leave on a waste ground: a digger, blocks, pipes, a caravan, a sofa, garden chairs."""
from matters import *
import random

def outline_box(b, pts, y0, y1, m):
    """A flat outline in (x, z), counter-clockwise, given a thickness from y0 to y1."""
    n = len(pts)
    b.faces([(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts],
            [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(k, k + n, (k + 1) % n + n, (k + 1) % n) for k in range(n)], m)

def rounded(w, h, r, n=5, x=0, z=0):
    """A rectangle with round corners, its foot at z."""
    out = []
    for cx, cz, a0 in ((w / 2 - r, r, -math.pi / 2), (w / 2 - r, h - r, 0), (-w / 2 + r, h - r, math.pi / 2), (-w / 2 + r, r, math.pi)):
        out += [(x + cx + r * math.cos(a0 + k * math.pi / 2 / n), z + cz + r * math.sin(a0 + k * math.pi / 2 / n)) for k in range(n + 1)]
    return out

def smoothed(ob, bevel=.01, segments=2):
    m = ob.modifiers.new("b", "BEVEL")
    m.width, m.segments, m.limit_method, m.angle_limit = bevel, segments, "ANGLE", .6
    return ob

def digger(at, turn, col, body, dark, metal, glass, rust, seat):
    """A tracked digger, its arm down, forgotten since the works stopped. It looks towards +x."""
    b = Build()
    for s in (-1, 1):
        y0, y1 = s * .95 - .23, s * .95 + .23
        outline_box(b, rounded(3.1, .78, .38, 7), y0, y1, dark)
        outline_box(b, rounded(2.5, .42, .2, 5, 0, .18), y0 - .02, y1 + .02, rust)
        for k in range(26):
            u = k / 26 * 2
            x, z = (-1.2 + 2.4 * u, .78) if u < 1 else (1.2 - 2.4 * (u - 1), -.03)
            b.box(x, s * .95, z, .1, .5, .05, dark)
        for x in (-1.1, 1.1):
            b.tube((x, y0 - .04, .39), (x, y1 + .04, .39), .27, .27, rust, 18)
        for x in (-.66, -.22, .22, .66):
            b.tube((x, y0 - .03, .24), (x, y1 + .03, .24), .13, .13, dark, 12)
    b.box(0, 0, .42, 1.7, 1.5, .36, dark)
    b.tube((0, 0, .78), (0, 0, .95), .62, .62, rust, 24)
    b.done(at, turn, col=col, name="digger")
    up = Build()
    outline_box(up, [(-1.75, .95), (1.05, .95), (1.05, 1.2), (.4, 1.3), (-1.0, 1.3), (-1.2, 1.95), (-1.65, 1.95), (-1.85, 1.6)], -1.1, 1.1, body)
    outline_box(up, [(-1.2, 1.3), (.1, 1.3), (.05, 1.85), (-1.2, 1.95)], -1.1, -.15, body)
    for k in range(6):
        up.box(-1.45 + .2 * k, -1.11, 1.42, .11, .02, .34, dark)
    cab = [(-.75, 1.25), (.95, 1.25), (.95, 1.8), (.62, 2.78), (-.68, 2.8), (-.78, 2.0)]
    outline_box(up, [(x * .97 + .003, 1.27 + (z - 1.27) * .97) for x, z in cab], .22, 1.02, glass)
    for y in (.2, 1.03):
        for (x0, z0), (x1, z1) in zip(cab, cab[1:] + cab[:1]):
            up.tube((x0, y, z0), (x1, y, z1), .045, .045, body, 6)
    for x, z in cab:
        up.tube((x, .2, z), (x, 1.03, z), .045, .045, body, 6)
    outline_box(up, [(-.78, 1.25), (.95, 1.25), (.95, 1.72), (-.78, 1.72)], .19, 1.04, body)
    up.box(-.03, .62, 2.79, 1.42, .92, .07, body)
    up.box(-.2, .6, 1.72, .45, .45, .5, seat)
    # The arm: a bent boom, a stick, a bucket with its teeth on the ground.
    boom = [(.55, 1.2), (.95, 1.25), (2.05, 2.85), (3.4, 3.2), (3.42, 3.42), (1.85, 3.2), (.6, 1.6)]
    outline_box(up, boom, -.42, -.16, body)
    stick = [(3.2, 3.55), (3.55, 3.5), (3.98, 1.0), (3.78, .95), (3.15, 3.1)]
    outline_box(up, stick, -.38, -.2, body)
    outline_box(up, [(3.7, .95), (4.05, 1.05), (4.2, .62), (4.0, .16), (3.55, .02), (3.3, .1), (3.5, .3), (3.52, .7)], -.64, .06, rust)
    for k in range(5):
        up.box(3.27, -.58 + .15 * k, .03, .2, .07, .06, metal)
    for a, c in (((1.0, -.29, 1.15), (2.0, -.29, 2.5)), ((2.0, -.29, 3.32), (3.2, -.29, 3.6)), ((3.62, -.29, 3.0), (3.98, -.29, 1.45))):
        a, c = Vector(a), Vector(c)
        up.tube(a, a.lerp(c, .6), .075, .075, dark, 10)
        up.tube(a.lerp(c, .55), c, .04, .04, metal, 8)
    smoothed(up.done(at, turn + .25, col=col, name="digger"), .018)

def block(m, col, name="block"):
    """A hollow block of 50 x 20 x 20 cm."""
    b = Build()
    for y in (-.082, .082):
        b.box(0, y, 0, .494, .033, .19, m)
    for x in (-.23, -.077, .077, .23):
        b.box(x, 0, 0, .032, .135, .19, m)
    b.box(0, 0, 0, .43, .135, .03, m)
    return smoothed(b.done((0, 0, 0), 0, col=col, name=name), .004, 1)

def pallet(b, x, y, z, m, turn=0):
    c, s = math.cos(turn), math.sin(turn)
    put = lambda u, v, h, w, d, t: b.box(x + c * u - s * v, y + s * u + c * v, z + h, w, d, t, m, 0, turn)
    for v in (-.36, 0, .36):
        put(0, v, 0, 1.2, .1, .02)
        for u in (-.53, 0, .53):
            put(u, v, .02, .14, .1, .08)
    for u in np.linspace(-.55, .55, 7):
        put(u, 0, .1, .1, .8, .022)

def pipe(x, y, z, r, long, turn, m, col):
    """A concrete pipe lying on its side, with its collar."""
    n, q = 36, r * .84
    prof = [(q, 0), (r, 0), (r, long * .86), (r * 1.13, long * .9), (r * 1.13, long), (r * .97, long), (q, long * .9)]
    V = [(p * math.cos(k * tau / n), p * math.sin(k * tau / n), h - long / 2) for p, h in prof for k in range(n)]
    F = [(j * n + k, j * n + (k + 1) % n, (j + 1) % len(prof) * n + (k + 1) % n, (j + 1) % len(prof) * n + k) for j in range(len(prof)) for k in range(n)]
    ob = mesh("pipe", V, F, m, col, True)
    ob.data.set_sharp_from_angle(angle=.7)
    ob.location, ob.rotation_euler = (x, y, z + r), (math.pi / 2, 0, turn)
    return ob

def mixer(at, turn, col, orange, metal, dark, grey):
    """A small concrete mixer, its drum still full of dry cement."""
    b = Build()
    for s in (-1, 1):
        b.tube((-.35, s * .33, 0), (0, s * .3, .85), .025, .025, orange, 8)
        b.tube((.45, s * .33, 0), (0, s * .3, .85), .025, .025, orange, 8)
        b.tube((-.35, s * .4, .16), (-.35, s * .33, .16), .16, .16, dark, 16)
    b.tube((-.35, -.4, .16), (-.35, .4, .16), .02, .02, metal, 6)
    b.box(-.28, .0, .55, .34, .3, .34, orange)
    b.done(at, turn, col=col, name="mixer")
    d = Build()
    d.turned([(.0, -.4), (.2, -.4), (.36, -.22), (.37, .05), (.22, .42), (.235, .44), (.2, .42), (.33, .05), (.0, .02)], 0, 0, 0, orange, 26)
    d.turned([(.38, -.12), (.4, -.11), (.4, -.07), (.38, -.06)], 0, 0, 0, dark, 30)
    d.turned([(.0, .0), (.3, .0), (.29, .06), (.0, .1)], 0, 0, 0, grey, 20)
    o = d.done((at[0], at[1], at[2] + .95), turn, col=col, name="mixer", smooth=True)
    o.rotation_euler = (0, .75, turn)

def caravan(at, turn, col, shell, band, glass, dark, metal, curtain):
    """An old caravan on blocks: the site office, then the club house. Its side looks towards -y."""
    b = Build()
    L, H, W = 4.3, 2.0, 2.05
    side = [(-L / 2 + .12, .5), (L / 2 - .2, .5), (L / 2, .85), (L / 2 - .12, 1.7), (L / 2 - .45, 2.38), (L / 2 - .8, 2.5), (-L / 2 + .7, 2.52), (-L / 2 + .3, 2.4), (-L / 2 + .02, 1.7), (-L / 2, .8)]
    outline_box(b, side, -W / 2, W / 2, shell)
    smoothed(b.done(at, turn, col=col, name="caravan"), .07, 4)
    b = Build()
    f = -W / 2
    b.box(0, f - .004, 1.02, L - .12, .012, .16, band)
    b.box(0, f - .004, .92, L - .14, .012, .04, band)
    for x, w in ((-1.2, 1.15), (1.45, .8)):
        b.box(x, f - .012, 1.35, w + .1, .03, .72, metal)
        b.box(x, f - .02, 1.4, w, .03, .62, glass)
        b.box(x - w * .32, f - .026, 1.4, w * .3, .026, .6, curtain)
        b.box(x + w * .36, f - .026, 1.4, w * .22, .026, .6, curtain)
    b.box(.32, f - .012, .58, .66, .03, 1.72, metal)
    b.box(.32, f - .02, .61, .6, .03, 1.66, shell)
    b.box(.32, f - .03, 1.62, .36, .03, .42, glass)
    b.box(.54, f - .06, 1.32, .03, .05, .12, dark)
    b.box(.32, f - .32, .0, .62, .4, .2, metal)
    b.tube((-.35, f - .02, .34), (-.35, W / 2 + .02, .34), .32, .32, dark, 24)
    b.tube((-.35, f - .03, .34), (-.35, W / 2 + .03, .34), .18, .18, metal, 16)
    for x in (-1.7, 1.6):
        for y in (-.8, .8):
            b.box(x, y, 0, .2, .4, .5, metal)
    for s in (-1, 1):
        b.tube((L / 2 - .3, s * .5, .48), (L / 2 + .95, 0, .46), .035, .035, dark, 8)
    b.tube((L / 2 + .75, 0, 0), (L / 2 + .75, 0, .5), .03, .03, dark, 8)
    b.turned([(.12, 0), (.12, .55), (.05, .62), (.05, .68), (.0, .68)], L / 2 + .42, .02, .46, band, 14)
    # The roof window, and the chimney of the stove.
    b.box(-.4, 0, 2.5, .6, .5, .1, metal)
    b.tube((1.1, .3, 2.45), (1.1, .3, 2.85), .05, .05, metal, 10)
    b.done(at, turn, col=col, name="caravan")

def toilet(at, turn, col, blue, roof, dark):
    b = Build()
    b.box(0, 0, .0, 1.12, 1.12, .12, dark)
    b.box(0, 0, .12, 1.06, 1.06, 2.0, blue)
    for q in (-.5, .5):
        for r in (-.5, .5):
            b.box(q, r, .12, .1, .1, 2.04, blue)
    for k in range(6):
        b.box(-.4 + .16 * k, -.545, .35, .035, .03, 1.5, blue)
        for s in (-1, 1):
            b.box(s * .545, -.4 + .16 * k, .3, .03, .035, 1.6, blue)
    b.box(0, -.55, .16, .8, .03, 1.86, blue)
    b.box(.32, -.58, 1.05, .05, .04, .14, dark)
    b.turned([(.76, 0), (.78, .05), (.6, .14), (.2, .22), (.0, .23)], 0, 0, 2.14, roof, 4)
    for x in (-.25, 0, .25):
        b.box(x, -.56, 1.9, .16, .02, .05, dark)
    smoothed(b.done(at, turn, col=col, name="toilet"), .012)

def sofa(at, turn, col, cloth, foam, wood_):
    """Somebody carried it here one evening, and it never left. It looks towards -y."""
    def cushion(x, y, z, w, d, h, tilt=0, m=cloth, soft=.07):
        o = box(0, 0, 0, w, d, h, m, col, 0, 0)
        o.name = "sofa"
        o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Translation((x, y, z + h / 2)) @ Matrix.Rotation(tilt, 4, "X")
        q = o.modifiers.new("b", "BEVEL"); q.width, q.segments = min(soft, h * .45), 4
        q = o.modifiers.new("s", "SUBSURF"); q.levels = q.render_levels = 2
        t = bpy.data.textures.get("creases") or bpy.data.textures.new("creases", "CLOUDS"); t.noise_scale = .22
        q = o.modifiers.new("d", "DISPLACE"); q.texture, q.strength, q.texture_coords = t, .045, "GLOBAL"
        o.data.shade_smooth()
        return o
    cushion(0, .02, .12, 1.95, .8, .24)
    cushion(0, .36, .2, 1.95, .24, .68, -.16)
    for s in (-1, 1):
        cushion(s * .98, .0, .12, .24, .86, .5)
        cushion(s * .43, -.05, .34, .84, .64, .17, .02 * s)
        cushion(s * .43, .22, .44, .8, .2, .44, -.24)
    cushion(.25, -.2, .47, .24, .18, .05, 0, foam, .03)
    b = Build()
    for x in (-.85, .85):
        for y in (-.3, .3):
            b.tube((x, y, 0), (x, y, .16), .03, .035, wood_, 8)
    b.done(at, turn, col=col, name="sofa")

def chair(at, turn, col, m, fallen=False):
    """The moulded garden chair of every garden, with its slatted back. It looks towards -y."""
    b = Build()
    n = 7
    for k in range(n):   # the seat, a little hollow
        y = -.21 + .42 * k / (n - 1)
        b.box(0, y, .405 + .012 * abs(k - 3) / 3, .43, .066, .022, m)
    for k in range(7):   # the slats of the back
        x = -.18 + .06 * k
        z = .8 + .05 * math.cos(x * 7)
        b.tube((x, .2, .42), (x * 1.06, .31, z), .016, .013, m, 6)
    for k in range(6):
        x0, x1 = -.2 + k * .4 / 6, -.2 + (k + 1) * .4 / 6
        b.tube((x0, .31, .79 + .055 * math.cos(x0 * 7)), (x1, .31, .79 + .055 * math.cos(x1 * 7)), .024, .024, m, 7)
    for s in (-1, 1):
        b.tube((s * .2, .2, .42), (s * .215, .315, .8), .026, .02, m, 8)
        b.tube((s * .2, -.19, .42), (s * .25, -.25, 0), .027, .018, m, 8)
        b.tube((s * .2, .19, .42), (s * .25, .3, 0), .027, .018, m, 8)
        b.tube((s * .235, -.2, .42), (s * .27, -.18, .64), .02, .02, m, 7)
        b.box(s * .265, .02, .635, .055, .46, .022, m)
        b.tube((s * .265, .24, .645), (s * .21, .29, .7), .018, .018, m, 6)
    o = smoothed(b.done(at, turn, col=col, name="chair"), .006)
    if fallen:
        o.rotation_euler = (math.pi / 2 + .06, 0, turn)
        o.location.z += .32
    return o

def spool(x, y, col, wood_, metal, r=.52, h=.68):
    """The wooden drum of a cable, stood up: the best table there is."""
    for z in (0, h - .055):
        lathe([(.05, 0), (r, 0), (r + .004, .01), (r + .004, .045), (r, .055), (.05, .055)], x, y, z, wood_, col, 40).name = "spool"
    b = Build()
    for k in range(18):
        a = k * tau / 18
        b.box(x + .24 * math.cos(a), y + .24 * math.sin(a), .05, .02, .082, h - .1, wood_, 0, a)
    for k in range(4):
        a = k * tau / 4 + .4
        b.turned([(.022, 0), (.02, .012), (.0, .014)], x + .16 * math.cos(a), y + .16 * math.sin(a), h, metal, 10)
    b.done(col=col, name="spool")

def cooler(at, turn, col, blue, white, dark):
    b = Build()
    b.box(0, 0, 0, .5, .3, .3, blue)
    b.box(0, 0, .3, .53, .33, .07, white)
    b.box(0, -.158, .12, .22, .012, .08, white)
    for s in (-1, 1):
        b.tube((s * .272, 0, .2), (s * .272, 0, .47), .011, .011, white, 6)
    b.tube((-.272, 0, .47), (.272, 0, .47), .013, .013, white, 8)
    smoothed(b.done(at, turn, col=col, name="cooler"), .02, 3)

def tyres(x, y, col, rubber, rnd, n=3):
    for k in range(n):
        prof = [(.19, .03), (.22, .0), (.3, .0), (.335, .04), (.34, .1), (.335, .16), (.3, .2), (.22, .2), (.19, .17), (.24, .15), (.25, .1), (.24, .05), (.19, .03)]
        o = lathe(prof, x + .03 * rnd.gauss(0, 1), y + .03 * rnd.gauss(0, 1), .19 * k, rubber, col, 30)
        o.name = "tyre"

def van(at, turn, col, paint_, glass, dark, metal, lamp):
    """A small white van, as every builder has. It looks towards +x, its side towards -y."""
    b = Build()
    body = [(-1.98, .35), (1.95, .35), (2.03, .6), (1.98, .88), (1.05, 1.08), (.45, 1.78), (.2, 1.84), (-1.9, 1.86), (-2.0, 1.7), (-2.03, .8)]
    outline_box(b, body, -.83, .83, paint_)
    smoothed(b.done(at, turn, col=col, name="van"), .06, 3)
    b = Build()
    outline_box(b, [(.0, 1.12), (.92, 1.12), (.42, 1.7), (.0, 1.72)], -.836, .836, glass)
    outline_box(b, [(1.0, 1.12), (1.06, 1.1), (.5, 1.76), (.44, 1.74)], -.68, .68, glass)
    b.box(-2.02, 0, 1.15, .03, 1.3, .5, glass)
    for x in (-1.3, 1.28):
        for s in (-1, 1):
            b.tube((x, s * .7, .31), (x, s * .845, .31), .31, .31, dark, 24)
            b.tube((x, s * .8, .31), (x, s * .855, .31), .18, .18, metal, 16)
    for x in (-2.02, 2.0):
        b.box(x, 0, .36, .12, 1.66, .2, dark)
    for s in (-1, 1):
        b.box(1.95, s * .62, .72, .12, .3, .16, metal)
        b.box(-2.01, s * .74, .85, .04, .12, .3, lamp)
        b.box(.86, s * .9, 1.12, .08, .16, .14, dark)
    b.box(-.05, -.84, .5, .012, .012, 1.2, dark)
    b.box(-.7, -.842, 1.0, 1.1, .012, .02, dark)
    b.done(at, turn, col=col, name="van")

def parasol(at, lean, col, a_, c_, pole):
    """Two colours, faded by the sun, and a little crooked."""
    b = Build()
    b.tube((0, 0, 0), (0, 0, 2.35), .02, .018, pole, 8)
    n, r = 8, 1.25
    for k in range(n):
        for j in range(5):
            u0, u1 = j / 5, (j + 1) / 5
            z = lambda u: 2.32 - .5 * u ** 1.6
            p = lambda u, t: (r * u * math.cos((k + t) * tau / n), r * u * math.sin((k + t) * tau / n), z(u) - .05 * u * math.sin(t * math.pi))
            for t in range(4):
                b.faces([p(u0, t / 4), p(u1, t / 4), p(u1, (t + 1) / 4), p(u0, (t + 1) / 4)], [(0, 1, 2, 3)], a_ if k % 2 else c_)
        for t in range(6):
            q = lambda t, dz: (r * math.cos((k + t / 6) * tau / n), r * math.sin((k + t / 6) * tau / n), 1.82 - .05 * math.sin(t / 6 * math.pi) - dz)
            b.faces([q(t, 0), q(t + 1, 0), q(t + 1, .13), q(t, .13)], [(0, 1, 2, 3)], a_ if k % 2 else c_)
        b.tube((0, 0, 1.75), (r * .72 * math.cos(k * tau / n), r * .72 * math.sin(k * tau / n), 1.98), .006, .006, pole, 4)
    o = b.done(at, 0, col=col, name="parasol")
    o.rotation_euler = (*lean, .3)
    lathe([(.0, 0), (.24, 0), (.24, .05), (.05, .08), (.04, .3), (.0, .3)], at[0], at[1], 0, pole, col, 20).name = "parasol-foot"
