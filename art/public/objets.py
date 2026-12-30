"""What people hold, sit on or lean on."""
from atelier import *
import pose


def turned(name, rows, mat, w, at, axis, n=16):
    """A round object along `axis`: rows of (radius, height)."""
    axis = pose.unit(axis)
    x = pose.unit(np.cross(axis, [0.31, 0.87, 0.4]))
    y = np.cross(axis, x)
    a = np.arange(n) * tau / n
    v = np.concatenate([at + axis * h + r * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y) for r, h in rows])
    faces = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rows) - 1) for i in range(n)]
    return piece(name, v, faces, np.repeat(w[None], len(v), 0), mat)


def held(kind, side, v):
    """An object in the closed hand `side`, before the attitude is given."""
    j, s = corps.joints(v), "_" + side
    hand, mid = j["hand" + s][0], j["middle_01" + s][0]
    across = pose.unit(j["index_01" + s][0] - j["pinky_01" + s][0])
    along = pose.unit(mid - hand)
    palm = np.cross(along, across) * (-1 if side == "r" else 1)
    k = np.linalg.norm(mid - hand) / 0.095
    grip = mid + along * 0.012 * k + palm * 0.036 * k
    w = np.zeros(len(NAMES), np.float32)
    w[index("hand" + s)] = 1
    if kind == "pastis":
        glass = plain("verre", "#e9eee6", 0.1)
        return {"verre": turned("verre", [(0.0275, 0.044), (0.03, 0.062), (0.0285, 0.062), (0.027, 0.045)], glass, w, grip, across),
                "pastis": turned("pastis", [(0.001, -0.035), (0.024, -0.035), (0.026, -0.019), (0.0296, 0.045), (0.001, 0.045)], plain("pastis", "#ecd97a", 0.2), w, grip, across)}
    if kind == "rose":
        return {"verre": turned("verre", [(0.001, -0.075), (0.03, -0.074), (0.004, -0.069), (0.004, -0.02), (0.02, -0.002)], plain("pied", "#e9eee6", 0.1), w, grip, across),
                "bord": turned("bord", [(0.033, 0.034), (0.029, 0.072), (0.0275, 0.07), (0.031, 0.036)], plain("verre", "#e9eee6", 0.1), w, grip, across),
                "rose": turned("rose", [(0.002, -0.006), (0.021, -0.001), (0.0325, 0.028), (0.033, 0.036), (0.001, 0.036)], plain("rose", "#e8a090", 0.2), w, grip, across)}
    if kind == "telephone":
        at = mid + (along * 0.035 + palm * 0.045 + across * 0.02) * k  # lying on the fingers, which are a little bent
        v = [at + along * a * 0.037 + across * b * 0.076 + palm * c * 0.0045 for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
        faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        return {"telephone": piece("telephone", v, faces, np.repeat(w[None], 8, 0), plain("telephone", "#23262c", 0.2))}
    if kind == "boule":
        r = 0.037
        rows = [(r * math.sin(t), -r * math.cos(t)) for t in np.linspace(0.02, math.pi - 0.02, 12)]
        return {"boule": turned("boule", rows, plain("boule", "#8d9298", 0.3), w, grip + palm * 0.012 * k, across, 20)}
    if kind == "eventail":
        n, r0, r1 = 13, 0.045, 0.175
        a = np.linspace(-1.15, 1.15, n)
        q = []
        for r in (r0, r1):
            for i, t in enumerate(a):
                q.append(grip + across * (math.cos(t) * r + 0.02) + along * math.sin(t) * r + palm * (0.004 if i % 2 else -0.004) * r / r1)
        faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
        fan = piece("eventail", q, faces, np.repeat(w[None], 2 * n, 0), plain("eventail", "#c8473d", 0.8))
        return {"eventail": fan, "manche": turned("manche", [(0.004, -0.05), (0.006, 0.0), (0.012, 0.066)], plain("manche", "#6b4527"), w, grip, across, 8)}
    return {}


def tube(path, r, n=8):
    path = np.array(path, float)
    v, faces = [], []
    for i, q in enumerate(path):
        d = pose.unit(path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)])
        x = pose.unit(np.cross(d, [0.13, 0.9, 0.42]))
        y = np.cross(d, x)
        v += [q + r * (math.cos(k * tau / n) * x + math.sin(k * tau / n) * y) for k in range(n)]
    for i in range(len(path) - 1):
        faces += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    return v, faces


def standing(kind, body, at):
    """Objects that stay on the ground once the attitude is given: a stick, a folding chair."""
    floor = body.floor
    none = np.zeros(len(NAMES), np.float32)

    def ob(name, v, faces, mat):
        return piece(name, v, faces, np.repeat(none[None], len(v), 0), mat)

    if kind == "canne":
        top = (at["hand_l"] + at["hand_r"]) / 2 + np.array([0, -0.06, -0.02]) * body.size
        path = [[top[0], top[1] - 0.05, floor], [top[0], top[1] - 0.01, top[2] - 0.05]]
        path += [[top[0], top[1] + 0.045 - 0.05 * math.cos(t), top[2] - 0.03 + 0.045 * math.sin(t)] for t in np.linspace(0.1, 2.9, 7)]
        return {"canne": ob("canne", *tube(path, 0.009), plain("canne", "#5c3a20", 0.5))}
    if kind == "chaise":
        z = floor + 0.45
        y = at["pelvis"][1] - 0.13
        wood, metal = fabric("toile", ("rayures", "#e8dcc0", "#2f6b8a", 0.08)), plain("tube", "#aeb4b8", 0.4)
        n, v, faces = 9, [], []
        for k in range(5):  # canvas that sags a little
            for i in range(n):
                x = (i / (n - 1) - 0.5) * 0.46
                v.append([x, y + (k / 4 - 0.5) * 0.42, z - 0.02 - 0.022 * (1 - (x / 0.23) ** 2)])
        faces = [(k * n + i, k * n + i + 1, (k + 1) * n + i + 1, (k + 1) * n + i) for k in range(4) for i in range(n - 1)]
        m = len(v)
        for k in range(4):
            for i in range(n):
                x = (i / (n - 1) - 0.5) * 0.46
                v.append([x, y + 0.27 + 0.03 * k / 3 + 0.02 * (1 - (x / 0.23) ** 2), z + 0.2 + 0.22 * k / 3])
        faces += [(m + k * n + i, m + k * n + i + 1, m + (k + 1) * n + i + 1, m + (k + 1) * n + i) for k in range(3) for i in range(n - 1)]
        out = {"toile": ob("toile", v, faces, wood)}
        tv, tf = [], []
        for s in (-1, 1):
            x = s * 0.235
            for path in ([[x, y - 0.25, floor], [x, y + 0.21, z - 0.01], [x, y + 0.31, z + 0.45]], [[x, y + 0.26, floor], [x, y - 0.21, z - 0.01], [x, y - 0.21, z - 0.005], [x, y + 0.2, z]]):
                q, f = tube(path, 0.011, 6)
                tf += [[i + len(tv) for i in g] for g in f]
                tv += q
        for path in ([[-0.235, y - 0.25, floor + 0.012], [0.235, y - 0.25, floor + 0.012]], [[-0.235, y + 0.26, floor + 0.012], [0.235, y + 0.26, floor + 0.012]]):
            q, f = tube(path, 0.011, 6)
            tf += [[i + len(tv) for i in g] for g in f]
            tv += q
        out["tubes"] = ob("tubes", tv, tf, metal)
        return out
    return {}
