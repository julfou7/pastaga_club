"""Stand-ins on the seats, only for the still pictures: the game has its own public."""
SKIN = [flat(f"skin{i}", c, .6) for i, c in enumerate(("#e2b08c", "#c98f68", "#8a5a3c", "#efc6a4", "#a8714c"))]; CLOTH = [flat(f"cloth{i}", c, .85) for i, c in enumerate(("#f1ede2", "#28527a", "#b8402f", "#dfae3a", "#4a7d62", "#7d93a8", "#d9cfbc", "#33363c", "#c9718a", "#7fb0c4"))]; HAIR = [flat(f"hair{i}", c, .8) for i, c in enumerate(("#2a201b", "#5a3d28", "#a9a39a", "#8a6238"))]
def person(k):
    b = Build(); sk, top, low, hr = rnd.choice(SKIN), CLOTH[k % 10], rnd.choice(CLOTH), rnd.choice(HAIR); l = rnd.gauss(0, .05); s = .94 + .12 * rnd.random()
    b.turned([(.0, -.02), (.15, .0), (.165, .08), (.14, .22), (.16, .38), (.175, .46), (.12, .53), (.055, .57), (.05, .62)], 0, .06, .46, top, 14, 1.1, .72); b.turned([(.0, 0), (.055, .02), (.082, .09), (.09, .15), (.08, .21), (.045, .25), (.0, .26)], 0, .03 + l, 1.05, sk, 14, .92, 1.05)
    if k % 3 == 0: b.turned([(.17, .0), (.165, .015), (.1, .02), (.098, .1), (.07, .125), (.0, .13)], 0, .02 + l, 1.23, rnd.choice((CLOTH[0], CLOTH[6], CLOTH[1])), 16)
    elif k % 3 == 1: b.turned([(.098, 0), (.1, .06), (.07, .11), (.0, .125)], 0, .04 + l, 1.2, rnd.choice(CLOTH), 14); b.box(0, -.1 + l, 1.2, .13, .13, .015, rnd.choice(CLOTH))
    else: b.turned([(.097, 0), (.102, .07), (.08, .12), (.0, .145)], 0, .05 + l, 1.17, hr, 14)
    for q in (-1, 1):
        kn = (q * (.1 + .05 * rnd.random()), -.38, .5); b.tube((q * .09, .02, .5), kn, .085, .065, low, 10); b.tube(kn, (kn[0], -.36 + .06 * rnd.gauss(0, 1), .05), .058, .042, sk if k % 2 else low, 10); b.box(kn[0], -.42, 0, .09, .24, .08, CLOTH[7 if k % 4 else 0])
        e = (q * .24, -.06, .72); h = (q * (.06 + .1 * rnd.random()), -.3, .6 + .1 * rnd.random()); b.tube((q * .18, .06, .95), e, .05, .042, top, 8); b.tube(e, h, .036, .028, sk, 8)
    return b.done((0, 0, -500), 0, s, near, "person", True)
people = [person(k) for k in range(30)]
for _, side, count, a, e in STANDS:
    lo, first = (END["low"], END["first"]) if not side else (STEP["low"], STEP["first"]); n = int((e - a - .5) / .58) + 1
    for row in range(count):
        for i in range(n):
            u = a + .45 + i * .58
            if i % 10 == 9 or rnd.random() < (.12 if u > 8.5 or not side else 1.2 - .1 * max(0, u - 1) - .05 * row): continue
            o_, z = first + row * STEP["depth"], lo + row * STEP["rise"] - .44; t = 0 if not side else (-math.pi / 2 if side > 0 else math.pi / 2)
            copy_of(rnd.choice(people), (u, o_, z) if not side else (side * o_, u, z), t + .25 * rnd.gauss(0, 1), 1, near)
