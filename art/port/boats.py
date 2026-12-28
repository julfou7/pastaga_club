"""The boats of the harbour: sailing boats, motor boats, the pointed boats of the coast, and the shuttle.
The bow is towards +x, the water at z = 0. Metres."""
from matters import *

def pane_of(name="cabin-pane", low="#1c2b35", high="#7fa0b0"):
    """A window as one sees it from the quay: dark below, the sky on its upper half, and a slanted reflection. Painted, as
    the shapes of the game have no true reflections."""
    m = Mat(name); geo = place(m); x, y, z = (axis(m, geo, i) for i in range(3))
    slant = m.math("ADD", m.math("MULTIPLY", m.math("ADD", x, y), .8), m.math("MULTIPLY", z, .9))
    col = m.mix(m.ramp(m.noise(.7, 3, .5, co=geo), (.35, 0.), (.7, .55)), low, high)
    col = m.mix(m.ramp(m.math("FRACT", m.math("MULTIPLY", slant, .62)), (.0, 0.), (.1, .55), (.22, .55), (.3, 0.)), col, high)
    return m.finish(col, .12, **{"Specular IOR Level": .8})
class Paints:
    """The matters that every boat shares, made once."""
    def __init__(self, steel, dark, rope, glass):
        self.steel, self.dark, self.rope, self.glass = steel, dark, rope, glass; self.pane = pane_of()
        self.gel, self.deck, self.cream = flat("gelcoat", "#f1efe7", .3), flat("nonskid", "#d9d8cf", .75), flat("cream-gel", "#e8dfca", .5)
        self.teak = wood("teak", "#a9774a", "#875a33", (1, 14, 14)); self.varnish = wood("varnish", "#9a5a2c", "#74401d", (1, 12, 12), .35); self.rubber = flat("rubber", "#1f2022", .85); self.seal = flat("seal", "#3c4245", .5)
        self.fender = [flat("fender0", "#eceae2", .5), flat("fender1", "#24507c", .5), flat("fender2", "#2b2d30", .6)]; self.orange = flat("orange", "#e0632b", .6); self.navy = flat("navy", "#21405f", .8); self.engine = flat("engine", "#2c3136", .35)
        self.tri = [flat("jack%d" % i, c, .8) for i, c in enumerate(("#24498f", "#f4f0e6", "#c5392f"))]
def loft(b, rows, mats, close=False):
    """Skin between sections. `rows`: for each section, its points; `mats`: one matter for each strip. Shares its points, so that it looks smooth."""
    o, k = len(b.v), len(rows[0]); b.v += [tuple(p) for r in rows for p in r]
    for j in range(len(rows) - 1):
        for i in range(k if close else k - 1): i2 = (i + 1) % k; b.f.append((o + j * k + i, o + (j + 1) * k + i, o + (j + 1) * k + i2, o + j * k + i2)); b.i.append(b.mat(mats[i % len(mats)]))
def ring(b, c, r, t, m, way="y", n=16, colours=None):
    """A lifebuoy or a tyre, standing up: its hole looks along `way`."""
    c = Vector(c); at = lambda a: c + (Vector((math.cos(a), 0, math.sin(a))) if way == "y" else Vector((0, math.cos(a), math.sin(a)))) * r
    for k in range(n): b.tube(at(k * tau / n), at((k + 1) * tau / n), t, t, colours[k * len(colours) // n] if colours else m, 7)
def line_(b, a, c, sag, r, m, n=6):
    a, c = Vector(a), Vector(c); q = [a.lerp(c, i / n) - Vector((0, 0, sag * 4 * i / n * (1 - i / n))) for i in range(n + 1)]
    for p1, p2 in zip(q, q[1:]): b.tube(p1, p2, r, r, m, 4)
def hull(b, P, long, wide, free, main, band, under, double=False, full=.8, deck=None, rise=.45, rail=None):
    """The shell and its deck. Returns `side(u)`: half width, height of the edge and x, for u from the stern (0) to the bow (1)."""
    def side(u):
        if double: hw = max(.0, math.sin(math.pi * min(1, max(0, .035 + .93 * u)))) ** .62
        else: hw = (1 - max(0, (u - .42) / .58) ** 2.3) * (full + (1 - full) * math.sin(min(1, u / .42) * math.pi / 2))
        sheer = free * (1 + rise * (((u - .38) / .62) ** 2 if u > .38 else (.9 if double else .18) * ((.38 - u) / .38) ** 2)); return wide / 2 * max(.012, hw), sheer, (u - .5) * long
    prof = [(.0, -.6), (.5, -.42), (.84, -.06), (.9, .1), (.955, .42), (.985, .6), (1., .8), (1.01, .87), (1., 1)]; strips = [under, under, band[1], main, main, band[0], main, rail or P.rubber]
    n = 24; us = [1 - (1 - j / n) ** 1.25 for j in range(n + 1)]
    for s in (-1, 1):
        rows = []
        for u in us:
            hw, sh, x = side(u); sharp = max(0, (u - .55) / .45); back = max(0, (.45 - u) / .45) if double else 0; q = []
            for r, t in prof:
                w_ = hw * r ** (1 + 2.2 * max(sharp, back)); rake = long * .055 * (t - .87) * sharp ** 2 - (long * .03 * (t - .87) * back ** 2 if double else 0)
                q.append((x + rake, s * w_, sh * t if t > 0 else free * t))
            rows.append(q if s < 0 else q[::1])
        loft(b, rows, strips)
        if not double: b.faces(rows[0] + [(rows[0][0][0], 0, rows[0][0][2]), (rows[0][-1][0], 0, rows[0][-1][2])], [tuple(range(len(prof))) + (len(prof) + 1, len(prof))], main)
    # A deck a little lower than the edge, slightly rounded.
    rows = []
    for u in us: hw, sh, x = side(u); rows.append([(x, q * hw * .97, sh * .94 + .05 * wide / 3 * (1 - q * q)) for q in (-1, -.5, 0, .5, 1)])
    loft(b, rows, [deck or P.deck])
    for s in (-1, 1):
        for a, c in zip(us[:-1], us[1:]): (h1, z1, x1), (h2, z2, x2) = side(a), side(c); b.tube((x1, s * h1 * .985, z1), (x2, s * h2 * .985, z2), .028, .028, rail or P.teak, 5)
    return side
def cabin(b, xs, half, z, high, m, lean=.16, front_=.5, back_=.12, top=None):
    """A deckhouse with leaning sides: from xs[0] (stern) to xs[1]. `front_`, `back_`: how far the ends lean, in heights. Returns its four top corners' half width and ends."""
    (x0, x1), h = xs, high; w0, w1 = (half, half) if not isinstance(half, tuple) else half; t0, t1 = w0 - lean * h, w1 - lean * h; a, c = x0 + back_ * h, x1 - front_ * h
    b.faces([(x0, -w0, z), (x1, -w1, z), (x1, w1, z), (x0, w0, z), (a, -t0, z + h), (c, -t1, z + h), (c, t1, z + h), (a, t0, z + h)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m)
    b.faces([(a, -t0, z + h), (c, -t1, z + h), (c, t1, z + h), (a, t0, z + h)], [(0, 1, 2, 3)], top or m); return a, c, t0, t1
def panes(b, P, xs, half, z, high, lean, count, lo, hi, gap=.08, glass=None):
    """Side windows on a deckhouse: from `lo` to `hi` of its height, each in its dark seal."""
    x0, x1 = xs; w0, w1 = (half, half) if not isinstance(half, tuple) else half; p = (x1 - x0) / count
    for s in (-1, 1):
        for i in range(count):
            for grow, off, m in ((.03, .008, P.seal), (0, .016, glass or P.pane)):
                q = []
                for x, v in ((x0 + i * p + gap / 2 - grow, lo), (x0 + (i + 1) * p - gap / 2 + grow, lo), (x0 + (i + 1) * p - gap / 2 + grow, hi), (x0 + i * p + gap / 2 - grow, hi)):
                    w = w0 + (w1 - w0) * (x - x0) / (x1 - x0) - lean * high * v; q.append((x, s * (w + off), z + high * v + (grow if v == hi else -grow)))
                b.faces(q, [(0, 1, 2, 3)], m)
def windscreen(b, P, x, half, z, high, lean, front_, count, lo, hi, glass=None):
    for i in range(count):
        for grow, off, m in ((.03, .01, P.seal), (0, .02, glass or P.pane)):
            q = []
            for t, v in ((i / count, lo), ((i + 1) / count, lo), ((i + 1) / count, hi), (i / count, hi)):
                w = half - lean * high * v; e = -1 if t == i / count else 1; q.append((x - front_ * high * v + off, -w + 2 * w * t - e * (.05 - grow), z + high * v + (grow if v == hi else -grow)))
            b.faces(q, [(0, 1, 2, 3)], m)
def rails(b, P, side, us, high=.6, wires=(.32, .6), inset=.93):
    pts = [side(u) for u in us]
    for s in (-1, 1):
        for h, z, x in pts: b.tube((x, s * h * inset, z), (x, s * h * inset, z + high), .014, .012, P.steel, 5)
        for v in wires:
            for (h1, z1, x1), (h2, z2, x2) in zip(pts, pts[1:]): b.tube((x1, s * h1 * inset, z1 + v), (x2, s * h2 * inset, z2 + v), .007, .007, P.steel, 3)
def bow_rail(b, P, side, u0, high=.65):
    """The rail that goes round the bow."""
    us = [u0, (u0 + 1) / 2, .97]; pts = [side(u) for u in us]
    for v in (high * .52, high):
        for s in (-1, 1):
            for (h1, z1, x1), (h2, z2, x2) in zip(pts, pts[1:]): b.tube((x1, s * h1 * .93, z1 + v), (x2, s * max(.1, h2 * .93), z2 + v), .015, .015, P.steel, 5)
        h, z, x = pts[-1]; b.tube((x, -max(.1, h * .93), z + v), (x, max(.1, h * .93), z + v), .015, .015, P.steel, 5)
    for h, z, x in pts:
        for s in (-1, 1): b.tube((x, s * max(.1, h * .93), z), (x, s * max(.1, h * .93), z + high), .015, .015, P.steel, 5)
def fenders(b, P, rnd, side, us):
    m = rnd.choice(P.fender)
    for u in us:
        for s in (-1, 1):
            h, z, x = side(u); y = s * (h + .1); b.turned([(.0, 0), (.05, .02), (.1, .1), (.1, .42), (.05, .52), (.02, .56), (.0, .57)], x, y, z * .92 - .72, m, 8); b.tube((x, y, z * .92 - .16), (x, s * h * .95, z + .3), .008, .008, P.rope, 3)
def ensign(b, P, x, z, y=0, k=1.):
    b.tube((x, y, z), (x - .28 * k, y, z + 1.05 * k), .012, .01, P.varnish, 5)
    for i, m in enumerate(P.tri):
        p = lambda u, v: (x - .28 * k - u * .62 * k, y + .07 * math.sin(u * 5 + v), z + 1.02 * k - .42 * k * v - .22 * k * u * u)
        for j in range(2): a, c = (i + j / 2) / 3, (i + (j + 1) / 2) / 3; b.faces([p(a, 0), p(c, 0), p(c, 1), p(a, 1)], [(0, 1, 2, 3)], m)
def boat(rnd, kind, long, hull_, band, sail, P, style=0):
    """Kinds: `yacht`, with its mast; `pointu`, the pointed fishing boat of the coast; `motor`: a day boat, a fishing boat with
    its wheelhouse, or a small launch, by `style`."""
    b = Build(); L = long; wide = L * (.3 if kind == "yacht" else .34); free = L * (.085 if kind == "yacht" else .1)
    side = hull(b, P, L, wide, free, hull_, band, band[1], kind == "pointu", .74 if kind == "yacht" else .86, P.teak if kind == "pointu" or style == 1 else None, .42 if kind == "yacht" else .62)
    zd = free * .97; X = lambda u: (u - .5) * L
    if kind == "yacht":
        # The coachroof, its portlights, its hatches and handrails.
        h = L * .046; a, c, t0, t1 = cabin(b, (X(.36), X(.74)), (wide * .29, wide * .17), zd, h, P.gel, .3, 1.6, .1, P.deck); panes(b, P, (X(.39), X(.67)), (wide * .283, wide * .195), zd, h, .3, 4, .3, .76, .26)
        b.box(X(.42), 0, zd + h, L * .07, wide * .2, .05, P.gel); b.box(X(.6), 0, zd + h, .52, .52, .05, P.seal); b.box(X(.6), 0, zd + h + .02, .44, .44, .045, P.pane); b.box(X(.83), 0, side(.83)[1] * .98, .46, .46, .06, P.seal)
        for s in (-1, 1): b.tube((X(.42), s * wide * .19, zd + h + .07), (X(.66), s * wide * .14, zd + h + .07), .014, .014, P.varnish, 5)
        # The spray hood, over the way down, then the cockpit with its teak, its wheel and its winches.
        pts = [(math.cos(t), math.sin(t)) for t in np.linspace(0, math.pi, 9)]; hood = [[(X(.385) - q * .1, wide * .27 * y, zd + h * .5 + .78 * z * (1 - .1 * q)) for y, z in pts] for q in (0, 1)] + [[(X(.385) + .75, wide * .24 * y, zd + h * .6 + .3 * z) for y, z in pts]]; loft(b, hood[1:0:-1] + [hood[0], hood[2]], [sail])
        for s in (-1, 1): b.faces([(X(.385) + .18 + .42 * q, s * wide * (.268 - .02 * q) + 0, zd + h * .5 + z_) for q, z_ in ((0, .16), (1, .1), (.8, .3), (0, .42))], [(0, 1, 2, 3)], P.pane)
        b.box(X(.2), 0, zd - .02, L * .27, wide * .3, .05, P.rubber); b.box(X(.2), 0, zd + .02, L * .25, wide * .24, .03, P.teak)
        for s in (-1, 1): b.box(X(.21), s * wide * .235, zd, L * .29, wide * .13, .3, P.gel); b.box(X(.21), s * wide * .235, zd + .3, L * .27, wide * .11, .03, P.teak); b.box(X(.21), s * wide * .31, zd, L * .3, .07, .48, P.gel); b.turned([(.09, 0), (.07, .05), (.08, .15), (.0, .16)], X(.31), s * wide * .31, zd + .48, P.steel, 8)
        ring(b, (X(.11), 0, zd + .95), .42, .018, P.steel, "x", 14); b.tube((X(.11), 0, zd), (X(.12), 0, zd + .95), .06, .04, P.gel, 8)
        for t in (0, 1.05, 2.1): b.tube((X(.11), .42 * math.cos(t), zd + .95 + .42 * math.sin(t)), (X(.11), -.42 * math.cos(t), zd + .95 - .42 * math.sin(t)), .008, .008, P.steel, 3)
        # Mast, two pairs of spreaders, shrouds, the boom under its cover, and the front sail rolled on its stay.
        H = L * 1.28; mx = .08 * L; b.tube((mx, 0, free), (mx, 0, H), L * .0085, L * .006, P.steel, 8); z = free + L * .13; e = -.33 * L
        b.tube((mx, 0, z), (e, 0, z), L * .006, L * .006, P.steel, 6); n = 9; rr = lambda u: L * (.012 + .013 * (1 - u) ** .7) * (1 + .1 * math.sin(u * 23))
        cov = [[(mx - .012 * L + (e - mx) * u * .97, .62 * rr(u) * math.cos(t), z + L * .004 + rr(u) * (1 + math.sin(t)) + (.9 * L * .02 * (1 - u) ** 3 if math.sin(t) > .3 else 0)) for t in np.linspace(0, tau, 9)[:-1]] for u in np.linspace(0, 1, n)]; loft(b, cov, [sail], True); b.faces(cov[0], [tuple(range(8))], sail); b.faces(cov[-1], [tuple(range(8))[::-1]], sail)
        for u in np.linspace(.12, .92, 6): b.box(mx + (e - mx) * u, 0, z - .01, .05, 1.36 * rr(u), 2.1 * rr(u) + .03, P.gel)
        for s in (-1, 1): b.tube((mx, s * .03, H * .46), (mx + (e - mx) * .45, s * .05, z + .1), .006, .006, P.rope, 3); b.tube((mx, s * .03, H * .46), (mx + (e - mx) * .85, s * .05, z + .1), .006, .006, P.rope, 3)
        for u, w in ((.42, .3), (.7, .24)):
            for s in (-1, 1): b.tube((mx, 0, H * u), (mx - .12, s * wide * w, H * u + .05), .024, .016, P.steel, 5)
        for s in (-1, 1): q = [(mx - .1, s * wide * .46, free * 1.02), (mx - .12, s * wide * .3, H * .42 + .05), (mx - .12, s * wide * .24, H * .7 + .05), (mx, 0, H * .97)]; [b.tube(p1, p2, .008, .008, P.dark, 3) for p1, p2 in zip(q, q[1:])]; b.tube(q[0], (mx, 0, H * .42), .007, .007, P.dark, 3)
        top, foot = Vector((mx, 0, H * .97)), Vector((X(.985), 0, side(.98)[1] + .18)); b.tube(top, foot, .012, .012, P.steel, 4); b.tube(top.lerp(foot, .05), top.lerp(foot, .5), L * .003, L * .006, P.gel, 7); b.tube(top.lerp(foot, .5), top.lerp(foot, .95), L * .006, L * .0085, sail if style % 2 else P.gel, 7); b.turned([(.09, 0), (.1, .12), (.0, .13)], foot.x - .04, 0, foot.z, P.steel, 8)
        b.tube((mx, 0, H), (X(.01), 0, free), .008, .008, P.dark, 3); b.box(mx, 0, H, .3, .02, .02, P.steel); b.tube((mx - .1, 0, H), (mx - .1, 0, H + .7), .008, .004, P.dark, 3); b.turned([(.0, 0), (.2, .02), (.22, .1), (.16, .18), (.0, .2)], mx + .24, 0, H * .52, P.gel, 12)
        rails(b, P, side, np.linspace(.06, .82, 8)); bow_rail(b, P, side, .82); h0, z0, x0 = side(.01)
        for v in (.32, .62): b.tube((x0, -h0 * .9, z0 + v), (x0, h0 * .9, z0 + v), .014, .014, P.steel, 5)
        for q in (-.25, .25): b.tube((x0 - .06, q * .6, z0 + .1), (x0 - .1, q * .6, -.2), .014, .014, P.steel, 4)
        for k in range(4): b.box(x0 - .08, 0, .05 + .24 * k, .05, .32, .025, P.steel)
        ring(b, (x0 + .05, h0 * .55, z0 + .42), .24, .05, P.orange, "x", 12); ensign(b, P, x0, z0 + .2, -h0 * .6)
        if style % 3 == 0:  # a tender on the front deck, upside down
            b.turned([(.0, .42), (.3, .4), (.48, .24), (.52, .05), (.5, 0)], X(.8), 0, side(.8)[1], P.fender[0] if style else P.navy, 12, 1.7, .9)
        fenders(b, P, rnd, side, (.28, .48, .66))
    elif kind == "pointu":
        for u, w in ((.1, .5), (.3, .8), (.72, .75)): h, z, x = side(u); b.box(x, 0, z * .93, .26, 2 * h * .94, .05, P.varnish)
        b.box(X(.46), 0, zd - .1, L * .27, wide * .42, .5, P.gel); b.box(X(.46), 0, zd + .4, L * .29, wide * .46, .05, P.varnish); b.box(X(.46), 0, zd + .45, L * .12, wide * .24, .05, P.teak)
        for s in (-1, 1): b.box(X(.46), s * wide * .212, zd + .12, L * .16, .012, .16, P.pane); b.tube((X(.36), s * wide * .17, zd + .52), (X(.56), s * wide * .17, zd + .52), .014, .014, P.varnish, 5)
        # The tall stem that ends the bow, the same at the stern, with its rudder and tiller.
        h, z, x = side(.985); b.tube((x - .03, 0, .1), (x + .1, 0, z + .1), .05, .06, band[0], 7); b.tube((x + .1, 0, z + .08), (x + .08, 0, z + .5), .06, .075, band[0], 8); b.turned([(.085, 0), (.09, .05), (.0, .1)], x + .08, 0, z + .5, P.gel, 8)
        h, z, x = side(.01); b.tube((x, 0, .1), (x - .05, 0, z + .16), .05, .06, band[0], 7); b.box(x - .14, 0, -.35, .3, .05, z + .45, P.varnish); b.tube((x - .12, 0, z + .14), (x + .95, 0, z + .34), .03, .022, P.varnish, 6)
        # Lateen rig: a short mast, the long yard, the sail tied around it.
        b.tube((.12 * L, 0, free), (.13 * L, 0, L * .62), L * .012, L * .008, P.varnish, 8); A, B = Vector((-.38 * L, 0, L * .22)), Vector((.42 * L, 0, L * .345)); n = 13
        for k in range(n): q0, q1 = A.lerp(B, k / n), A.lerp(B, (k + 1) / n); b.tube(q0, q1, L * (.006 + .004 * math.sin(math.pi * k / n)), L * (.006 + .004 * math.sin(math.pi * (k + 1) / n)), P.varnish, 6)
        r_ = lambda u: L * (.006 + .016 * math.sin(math.pi * min(1, u * .9 + .1)) * (1 + .16 * math.sin(u * 31))); T = [A.lerp(B, .04 + .92 * u) for u in np.linspace(0, 1, 15)]
        roll = [[(p.x, r_(u) * math.cos(t), p.z + L * .016 + r_(u) * math.sin(t)) for t in np.linspace(0, tau, 9)[:-1]] for p, u in zip(T, np.linspace(0, 1, 15))]; loft(b, roll, [sail], True)
        for u in np.linspace(.1, .9, 8): p = A.lerp(B, .04 + .92 * u); b.tube((p.x - .02, 0, p.z + L * .016), (p.x + .02, 0, p.z + L * .017), r_(u) * 1.1, r_(u) * 1.1, P.rope, 8)
        for s in (-1, 1): b.tube((.13 * L, 0, L * .6), (.02 * L, s * wide * .46, free), .008, .008, P.rope, 3)
        b.tube((.13 * L, 0, L * .62), (X(.98), 0, side(.98)[1] + .4), .008, .008, P.rope, 3)
        for s in (-1, 1):   # a painted rail, and pins for the oars; the oars lie along the deck
            for u in (.26, .62): h, z, x = side(u); b.tube((x, s * h * .97, z), (x, s * h * .97, z + .2), .018, .018, P.varnish, 5)
            b.tube((X(.2), s * wide * .3, zd + .1), (X(.8), s * wide * .2, zd + .16), .022, .018, P.teak, 5); b.box(X(.83), s * wide * .195, zd + .15, .5, .13, .02, P.teak)
        for k in range(5): t = k * 1.9; b.turned([(.0, 0), (.17, .02), (.2, .1), (.12, .16), (.0, .18)], X(.17) + .22 * math.cos(t), .2 * math.sin(t), zd + .05 + .03 * k, P.rope if k % 2 else P.navy, 9)
        b.box(X(.75), .1, side(.75)[1], .5, .36, .26, P.fender[1]); fenders(b, P, rnd, side, (.3, .5, .68))
    elif style == 1:
        # A fishing boat: wheelhouse in front, winch, boxes and nets at the stern, a gantry.
        z = free * 1.02; a, c, t0, t1 = cabin(b, (X(.46), X(.7)), (wide * .3, wide * .27), z, 1.95, P.gel, .05, .12, .02); panes(b, P, (X(.49), X(.67)), (wide * .297, wide * .276), z, 1.95, .05, 3, .55, .88, .14); windscreen(b, P, X(.7), wide * .27, z, 1.95, .05, .12, 3, .55, .88)
        b.box((a + c) / 2 + .1, 0, z + 1.95, c - a + .5, wide * .66, .09, band[0]); b.box(X(.62), 0, z + 2.04, .7, .5, .2, P.gel); b.tube((X(.58), 0, z + 2), (X(.57), 0, z + 4.3), .04, .02, P.steel, 6); b.box(X(.575), 0, z + 3.1, .05, 1.1, .04, P.steel); b.turned([(.0, 0), (.24, .02), (.26, .12), (.18, .2), (.0, .22)], X(.63), 0, z + 2.24, P.gel, 12)
        b.faces([(X(.46) - .02 + .0, wide * q, z + v) for q, v in ((-.12, .05), (.02, .05), (.02, 1.7), (-.12, 1.7))], [(0, 1, 2, 3)], P.varnish)
        for s in (-1, 1): b.tube((X(.08), s * wide * .33, z - .1), (X(.1), s * wide * .3, z + 1.9), .045, .04, band[0], 7); ring(b, (X(.58), s * (wide * .3 + .03), z + .6), .27, .055, None, "y", 12, [P.orange, P.gel, P.orange, P.gel])
        b.tube((X(.1), -wide * .3, z + 1.9), (X(.1), wide * .3, z + 1.9), .045, .045, band[0], 7); b.tube((X(.33), -wide * .2, z + .35), (X(.33), wide * .2, z + .35), .2, .2, P.steel, 12); [b.box(X(.33), s * wide * .21, z - .05, .5, .06, .7, band[0]) for s in (-1, 1)]
        for k in range(6): b.box(X(.2) + .3 * (k % 2), (k // 2 - 1) * .55, z - .04 + .28 * (k % 3 == 0), .6, .42, .26, (P.fender[1], P.orange, P.gel)[k % 3])
        for k in range(9): t = k * 2.4; b.turned([(.0, 0), (.24, .03), (.27, .12), (.15, .2), (.0, .22)], X(.27) + .3 * math.cos(t) - .5, .5 * math.sin(t) + .3, z + .02 * k, P.navy if k % 3 else P.orange, 8)
        bow_rail(b, P, side, .74, .7); rails(b, P, side, (.74, .72), .7); b.box(X(.86), 0, side(.86)[1], .5, .3, .24, P.steel); fenders(b, P, rnd, side, (.2, .42, .62))
    else:
        # A day boat: a long front deck with its cushions, a slanted windscreen, a hard top or an open bridge, an outboard.
        z = free * 1.02; h = .55; a, c, *_ = cabin(b, (X(.5), X(.87)), (wide * .36, wide * .16), z, h, P.gel, .35, 1.9, .0, P.deck); panes(b, P, (X(.54), X(.76)), (wide * .345, wide * .235), z, h, .35, 3, .25, .72, .3); b.box(X(.68), 0, z + h, L * .14, wide * .3, .09, P.cream if style else P.navy); b.box(X(.61), 0, z + h + .02, .5, .5, .05, P.pane)
        a, c, t0, t1 = cabin(b, (X(.3), X(.6)), (wide * .35, wide * .33), z + .1, 1.75, P.gel, .1, .62, .05); panes(b, P, (X(.33), X(.5)), (wide * .347, wide * .336), z + .1, 1.75, .1, 2, .46, .88, .16); windscreen(b, P, X(.6), wide * .33, z + .1, 1.75, .1, .62, 3, .42, .92)
        b.box((a + c) / 2 - .25, 0, z + 1.85, c - a + 1., wide * .7, .08, P.gel); b.box((a + c) / 2 - .25, 0, z + 1.93, c - a + .7, wide * .6, .05, P.deck); b.box(X(.3) + .03, 0, z + .15, .05, wide * .32, 1.5, P.pane); q = z + 1.95
        if style:   # the upper bridge, with its small screen, its seat and its canopy
            b.box(X(.42), 0, q, .5, wide * .4, .45, P.gel); b.faces([(X(.42) + .3, -wide * .22, q + .4), (X(.42) + .3, wide * .22, q + .4), (X(.42) + .12, wide * .2, q + .8), (X(.42) + .12, -wide * .2, q + .8)], [(0, 1, 2, 3)], P.pane); b.box(X(.36), 0, q, .5, wide * .36, .4, P.cream); b.box(X(.36) - .24, 0, q + .4, .1, wide * .36, .35, P.cream)
            for s in (-1, 1): b.tube((X(.3), s * wide * .3, q), (X(.31), s * wide * .29, q + 1.65), .02, .02, P.steel, 5); b.tube((X(.44), s * wide * .3, q), (X(.42), s * wide * .29, q + 1.65), .02, .02, P.steel, 5); b.tube((X(.29), s * wide * .31, q + .55), (X(.44), s * wide * .31, q + .55), .016, .016, P.steel, 5)
            b.box(X(.365), 0, q + 1.65, L * .15, wide * .64, .06, sail)
        for s in (-1, 1): b.tube((X(.33), s * wide * .33, q), (X(.3), s * wide * .22, q + .75), .035, .035, P.gel, 6)
        b.tube((X(.3), -wide * .22, q + .75), (X(.3), wide * .22, q + .75), .035, .035, P.gel, 6); b.turned([(.0, 0), (.24, .02), (.26, .12), (.18, .2), (.0, .22)], X(.3), 0, q + .78, P.gel, 12); b.tube((X(.3), wide * .18, q + .75), (X(.26), wide * .18, q + 2.4), .012, .005, P.dark, 4); b.tube((X(.3), -wide * .18, q + .75), (X(.27), -wide * .18, q + 1.7), .012, .005, P.gel, 4)
        # The cockpit: benches, a table; on the stern, the step to bathe and the engine.
        b.box(X(.05), 0, z - .05, .55, wide * .66, .45, P.gel); b.box(X(.05), 0, z + .4, .5, wide * .62, .1, P.cream if style else P.navy); b.box(X(.17), 0, z - .05, L * .16, wide * .5, .06, P.teak); b.box(X(-.025), 0, .22, .6, wide * .7, .07, P.teak)
        for q_ in ((0,) if style else (-.35, .35)): b.box(X(-.045), q_, .35, .42, .4, .75, P.engine); b.box(X(-.045), q_, 1.06, .5, .44, .2, P.engine); b.box(X(-.045), q_, .95, .505, .445, .05, P.fender[0]); b.box(X(-.055), q_, -.4, .18, .1, .8, P.engine)
        bow_rail(b, P, side, .56, .68); rails(b, P, side, (.38, .47, .56), .55, (.55,)); h0, z0, x0 = side(.02); ensign(b, P, x0, z0, h0 * .8); fenders(b, P, rnd, side, (.14, .36, .56))
    # Mooring lines, down to the water at the bow, and the anchor on its roller.
    if kind != "pointu": h, z, x = side(.97); b.box(x + .05, 0, z, .5, .12, .07, P.steel); b.tube((x + .28, 0, z + .03), (x + .16, 0, z - .42), .03, .02, P.steel, 5); b.box(x + .2, 0, z - .5, .1, .34, .1, P.steel)
    h, z, x = side(.93); line_(b, (x, h * .7, z + .04), (x + 2.6, h + .5, -.05), .1, .013, P.rope, 4)
    return b
def words(b, text, size, at, turn, m, spread=1.):
    """Painted letters, as thin shapes. `turn`: (Matrix) of the plane they lie on."""
    cu = bpy.data.curves.new("t", "FONT"); cu.body, cu.size, cu.align_x, cu.align_y, cu.resolution_u, cu.space_character = text, size, "CENTER", "CENTER", 2, spread; ob = bpy.data.objects.new("t", cu); link(ob); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    M = Matrix.Translation(at) @ turn; b.faces([M @ v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons], m); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
def shuttle(P, blue, white, red, yellow, name="LE PEUT-ÊTRE"):
    """The small ferry of the harbour, 17 m long: a closed cabin, benches on its roof, a wheelhouse."""
    b = Build(); L, B = 17., 4.6; H = 1.35; under = flat("antifoul", "#7c2f28", .7)
    # Hull: blue foot, white side, a black belt with its tyres. A square stern and a round bow.
    def side(u): return B / 2 * (1 if u < .7 else max(.06, 1 - ((u - .7) / .3) ** 2.6)), H + (.45 * ((u - .7) / .3) ** 2 if u > .7 else 0), (u - .5) * L
    prof = [(.5, -.5), (.86, -.2), (.95, .05), (.97, .34), (.985, .62), (1., .66), (1., .98), (1.005, 1)]; strips = [under, under, blue, blue, yellow, P.gel, P.gel]; us = [0, .1, .2, .3, .4, .5, .6, .7, .75, .8, .85, .9, .94, .97, .99, 1]
    for s in (-1, 1):
        rows = [[(x + (.5 * (t - 1) * max(0, (u - .7) / .3) ** 2), s * h * r, z * t if t > 0 else t * 1.) for r, t in prof] for u in us for h, z, x in [side(u)]]; loft(b, rows, strips); b.faces([*rows[0], (-L / 2, 0, -.5), (-L / 2, 0, H)], [tuple(range(8)) + (9, 8)], P.gel)
        for u1, u2 in zip(us, us[1:]): (h1, z1, x1), (h2, z2, x2) = side(u1), side(u2); b.tube((x1, s * (h1 + .03), z1 * .9), (x2, s * (h2 + .03), z2 * .9), .075, .075, P.rubber, 7)
        for q in (-7.4, -5, -2.6, -.2, 2.2): ring(b, (q, s * (B / 2 + .12), .72), .27, .1, P.rubber, "y", 12); b.tube((q, s * (B / 2 + .06), .98), (q, s * (B / 2 - .06), 1.42), .014, .014, P.rope, 3)
    rows = [[(x, q * h, z) for q in (-1, 0, 1)] for u in us for h, z, x in [side(u)]]; loft(b, rows, [P.deck])
    b.box(-1.2, 0, H, 12.4, 4.4, .02, P.deck)
    # The cabin: panels below, a row of windows in their frames, a door amidships.
    x0, x1, half, lo, hi = -6.7, 4.3, 1.75, 2.14, 3.0; b.box((x0 + x1) / 2, 0, H, x1 - x0, 2 * half, 1.9, P.gel); q = x0 + .32; doors = (-1.55, 3.05)
    for s in (-1, 1):
        y = s * half; b.box((x0 + x1) / 2, y + s * .012, 1.62, x1 - x0, .024, .13, blue); b.box((x0 + x1) / 2, y + s * .03, 1.45, x1 - x0, .03, .03, P.steel); w = 1.22
        n = 8; pitch = (x1 - x0 - .3) / n
        for i in range(n):
            x = x0 + .15 + (i + .5) * pitch; w = pitch - .2
            if i in (4,):   # the sliding door, with its two panes and its rail
                b.box(x, y + s * .02, H + .04, w + .06, .05, 1.78, blue); b.box(x, y + s * .05, H + .95, w - .22, .02, .72, P.seal); b.box(x, y + s * .055, H + .98, w - .28, .02, .66, P.pane); b.box(x, y + s * .05, H + .16, w - .22, .02, .6, P.gel); b.box(x - w * .4, y + s * .08, H + .75, .03, .05, .3, P.steel); b.box(x + .3, y + s * .06, H + 1.84, w * 1.9, .05, .05, P.steel); continue
            b.box(x, y + s * .015, lo - .05, w + .1, .04, hi - lo + .1, P.steel); b.box(x, y + s * .03, lo - .01, w + .02, .03, hi - lo + .02, P.seal); b.box(x, y + s * .037, lo + .02, w - .04, .025, hi - lo - .04, P.pane)
            b.box(x, y + s * .045, hi - .24, w - .04, .02, .035, P.seal); b.box(x, y + s * .06, lo - .1, w + .14, .07, .03, P.gel)   # the part that opens, the sill
            # Backs of the seats and a curtain, seen through the glass.
            for k in (-.27, .12): b.box(x + k * w, y + s * .039, lo + .02, w * .26, .024, .24, P.navy)
            if i % 3 == 1: b.box(x - w * .4, y + s * .039, lo + .02, w * .14, .024, hi - lo - .04, P.cream)
        for k in (0, 3, 7): x = x0 + .15 + k * pitch; b.tube((x, y + s * .06, H + .06), (x, y + s * .06, 3.2), .022, .022, P.steel, 6)
        for x in (-3.96, 1.45): ring(b, (x, y + s * .1, 1.88), .24, .055, None, "y", 16, [P.orange, white, P.orange, white, P.orange, white, P.orange, white])
        words(b, name, .27, (-.1, s * (B / 2 + .012), 1.1), Matrix.Rotation(math.pi if s > 0 else 0, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "X"), P.navy, 1.12)
    # The two ends of the cabin.
    for e, x in ((-1, x0), (1, x1)):
        for y in (-1.15, 1.15): b.box(x + e * .015, y, lo - .05, .04, .96, hi - lo + .1, P.steel); b.box(x + e * .03, y, lo, .03, .86, hi - lo, P.pane)
        b.box(x + e * .02, 0, H + .04, .05, .92, 1.78, blue); b.box(x + e * .045, 0, H + .95, .02, .62, .66, P.pane)
    # The roof is a deck: a blue edge, a gutter, two rails, benches back to back, and the boxes of the life rafts.
    R = 3.25; b.box(-1.2, 0, R, 11.7, 4.0, .1, P.gel); b.box(-1.2, 0, R + .1, 11.5, 3.8, .012, P.deck)
    for s in (-1, 1): b.box(-1.2, s * 2.0, R - .06, 11.7, .035, .18, blue); b.box(-1.2, s * 2.02, R + .0, 11.7, .02, .035, yellow)
    for e in (-7.05, 4.65): b.box(e, 0, R - .06, .035, 4.0, .18, blue)
    posts = np.linspace(-6.9, 1.5, 10)
    for s in (-1, 1):
        for x in posts: b.tube((x, s * 1.86, R + .1), (x, s * 1.86, R + 1.05), .02, .02, P.steel, 6)
        for v, r in ((.38, .011), (.7, .011), (1.05, .024)): b.tube((-6.9, s * 1.86, R + v), (1.5, s * 1.86, R + v), r, r, P.steel, 6)
    for y in np.linspace(-1.86, 1.86, 5): b.tube((-6.9, y, R + .1), (-6.9, y, R + 1.05), .02, .02, P.steel, 6)
    for v, r in ((.38, .011), (.7, .011), (1.05, .024)): b.tube((-6.9, -1.86, R + v), (-6.9, 1.86, R + v), r, r, P.steel, 6)
    for x in (-5.9, -4.3, -2.7, -1.1):
        for y in (-1.02, 1.02):
            for k in range(3): b.box(x - .5 + .13 * k, y, R + .5, .1, 1.3, .03, P.teak); b.box(x + .24 + .13 * k, y, R + .5, .1, 1.3, .03, P.teak)
            for k in range(3): b.box(x - .02, y, R + .62 + .13 * k, .035, 1.3, .09, P.teak)
            for e in (-.55, .55): b.box(x, y + e, R + .1, .9, .04, .4, P.steel); b.box(x, y + e, R + .5, .04, .04, .48, P.steel)
    for y in (-.95, .95):
        b.tube((.35, y - .5, R + .42), (.35, y + .5, R + .42), .27, .27, P.gel, 14); [b.tube((.35, y + e - .02, R + .42), (.35, y + e + .02, R + .42), .278, .278, P.seal, 14) for e in (-.3, 0, .3)]; b.box(.35, y, R + .1, .5, .8, .1, P.steel)
    # The wheelhouse, its slanted screen, its door, and all that a boat carries on top.
    z = R + .1; a, c, *_ = cabin(b, (1.75, 4.1), (1.2, 1.12), z, 1.6, P.gel, .06, .22, .03); panes(b, P, (1.95, 3.55), (1.2, 1.14), z, 1.6, .06, 2, .45, .88, .14); windscreen(b, P, 4.1, 1.12, z, 1.6, .06, .22, 3, .45, .9); b.box(1.77, 0, z + .02, .05, .74, 1.5, blue); b.box(1.75, 0, z + .75, .05, .48, .55, P.pane)
    for s in (-1, 1): b.box(2.85, s * 1.18, z + .3, 1.9, .03, .1, blue)
    b.box(2.85, 0, z + 1.6, 2.7, 2.6, .07, P.gel); b.box(2.85, 0, z + 1.57, 2.76, 2.66, .05, blue); t = z + 1.67
    b.turned([(.0, 0), (.34, .02), (.36, .16), (.24, .26), (.0, .28)], 3.1, .55, t + .1, P.gel, 14); b.turned([(.08, 0), (.08, .12)], 3.1, .55, t, P.steel, 8); b.tube((3.85, -.55, t + .2), (4.1, -.55, t + .2), .11, .15, P.steel, 10); b.box(3.92, -.55, t, .06, .06, .16, P.steel)
    b.tube((2.2, 0, t), (2.1, 0, t + 1.7), .045, .025, P.steel, 7); b.box(2.14, 0, t + 1.05, .05, 1.1, .04, P.steel); [b.turned([(.05, 0), (.06, .08), (.0, .13)], 2.14, y, t + 1.09, m, 8) for y, m in ((-.5, red), (.5, P.gel))]; b.turned([(.05, 0), (.06, .08), (.0, .13)], 2.1, 0, t + 1.7, P.gel, 8)
    for y, h in ((-1.05, 1.9), (1.05, 1.5)): b.tube((1.85, y, t), (1.7, y, t + h), .012, .005, P.dark, 4)
    for y in (-.12, .12): b.tube((3.6, y, t + .1), (4.05, y, t + .1), .03, .07, yellow, 8)
    for k, m in enumerate((red, yellow, blue, white, red, yellow, blue, white)): p = Vector((2.1, 0, t + 1.6)).lerp(Vector((-6.9, 0, R + 1.5)), (k + .5) / 8) - Vector((0, 0, .35 * math.sin((k + .5) / 8 * math.pi))); b.faces([p + Vector((-.22, 0, .02)), p + Vector((.22, 0, .05)), p + Vector((0, .05, -.36))], [(0, 1, 2)], m)
    line_(b, (2.1, 0, t + 1.6), (-6.9, 0, R + 1.52), .35, .008, P.rope, 10); b.tube((-6.9, 0, R + .1), (-6.9, 0, R + 1.6), .022, .018, P.varnish, 6); ensign(b, P, -8.1, H + .1, 0, 1.5)
    # The front deck: its bulwark rail, hatch, bitts, a coiled rope, the anchor; the stern the same.
    fr = [side(u) for u in (.77, .83, .89, .94, .98)]
    for v, r in ((.42, .012), (.85, .022)):
        for s in (-1, 1): [b.tube((x1_, s * h1 * .95, z1 + v), (x2_, s * h2 * .95, z2 + v), r, r, P.steel, 6) for (h1, z1, x1_), (h2, z2, x2_) in zip(fr, fr[1:])]
        h, z_, x = fr[-1]; b.tube((x, -h * .95, z_ + v), (x, h * .95, z_ + v), r, r, P.steel, 6)
    for h, z_, x in fr: [b.tube((x, s * h * .95, z_), (x, s * h * .95, z_ + .85), .018, .018, P.steel, 6) for s in (-1, 1)]
    b.box(5.5, 0, H + .02, .8, .8, .12, P.gel); b.box(5.5, 0, H + .14, .72, .72, .03, blue)
    for x, z_ in ((6.7, 1.52), (-7.7, H)):
        for y in (-.9, .9): b.turned([(.12, 0), (.1, .05), (.07, .1), (.07, .3), (.12, .34), (.12, .4), (.0, .42)], x, y, z_, P.rubber, 10); 
        for k in range(4): b.turned([(.32 - .05 * k, 0), (.34 - .05 * k, .025), (.32 - .05 * k, .05)], x + .1, 0, z_ + .045 * k, P.rope, 16)
    for s in (-1, 1):
        for v, r in ((.45, .012), (.9, .022)): b.tube((-8.35, s * 2.1, H + v), (-6.8, s * 2.1, H + v), r, r, P.steel, 6)
        for x in (-8.35, -7.6, -6.8): b.tube((x, s * 2.1, H), (x, s * 2.1, H + .9), .018, .018, P.steel, 6)
    return b, side
