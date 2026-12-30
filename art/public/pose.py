"""Attitudes. An attitude is a turn for each bone, found from where the hands and the feet must go on this very body:
the same words (« croises », « hanches »...) suit a thin woman, a stout man or a child."""
import numpy as np
import corps

FINGERS = ("thumb", "index", "middle", "ring", "pinky")
# Order of the bones in the game: a parent always comes before its children.
BONES = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", *(b + s for s in ("_l", "_r") for b in ("clavicle", "upperarm", "lowerarm", "hand")),
         *(b + s for s in ("_l", "_r") for b in ("thigh", "calf", "foot"))]
PARENT = {b: corps.rig()[1][b][2] for b in BONES}
PARENT["pelvis"] = None


def turn(axis, a):
    x, y, z = np.asarray(axis, float) / np.linalg.norm(axis)
    c, s = np.cos(a), np.sin(a)
    return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s], [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s],
                     [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]])


def unit(v):
    return np.asarray(v, float) / max(1e-9, np.linalg.norm(v))


def frame(d, pole):
    d = unit(d)
    p = unit(pole - d * np.dot(pole, d))
    return np.c_[d, p, np.cross(d, p)]


def aim(d0, pole0, d1, pole1):
    return frame(d1, np.asarray(pole1, float)) @ frame(d0, np.asarray(pole0, float)).T


def curl(v, w, side, how):
    """Closes the fingers of one hand, once and for all. `how`: souple, prise (a glass), poing, plat."""
    j, names = corps.joints(v), corps.rig()[0]
    a = {"plat": (0.06, 0.1, 0.08, 0.05), "souple": (0.03, 0.17, 0.12, 0.2), "prise": (0.75, 0.85, 0.5, 0.45), "poing": (1.25, 1.5, 1.0, 0.6)}[how]
    s = "_" + side
    across = unit(j["index_01" + s][0] - j["pinky_01" + s][0])
    along = unit(j["middle_01" + s][0] - j["hand" + s][0])
    palm = np.cross(along, across) * (-1 if side == "r" else 1)  # out of the palm
    axis = np.cross(along, palm)  # turning around it brings the fingers towards the palm
    moves = {}
    free = how in ("souple", "plat")
    for f in FINGERS:
        R, at = np.eye(3), None
        if f == "thumb" and free:  # beside the palm, and a fifth shorter: MakeHuman's stands out like a hook
            d = unit(j["thumb_02" + s][0] - j["thumb_01" + s][0])
            R = aim(d, palm, unit(along + 0.42 * across + 0.3 * palm), palm)
            u = unit(j["thumb_03" + s][1] - j["thumb_02" + s][0])
            R = R @ (np.eye(3) - 0.2 * np.outer(u, u))
        if f != "thumb":  # fingers side by side
            d = unit(j[f + "_02" + s][0] - j[f + "_01" + s][0])
            a_ = np.arctan2(np.dot(d, across), np.dot(d, along))
            R = turn(np.cross(along, across), (-1.0 if free else -0.8) * a_)
        for k in (1, 2, 3):
            b = f"{f}_0{k}{s}"
            h = j[b][0]
            at = h if at is None else at + R @ (h - last)
            last = h
            if f == "thumb" and free:
                R = R if k == 1 else R @ turn(np.cross(u, unit(palm - 0.8 * across)), 0.12)
            elif f == "thumb":
                R = turn(np.cross(unit(j[b][1] - j[b][0]), unit(palm * 0.6 + across * -1)), a[3] * (0.9 if k == 1 else 0.6)) @ R
            else:
                R = turn(axis, a[k - 1] * {"index": 0.85, "middle": 1, "ring": 1.08, "pinky": 1.12}[f]) @ R
            moves[names.index(b)] = (R.copy(), h, at.copy())
    return moves


def bend(q, w, moves):
    """Moves points with the bones of `moves`, the others stay."""
    out = q.copy()
    for i, (R, h, at) in moves.items():
        k = w[:, i:i + 1]
        if k.max() > 0:
            out += k * ((q - h) @ R.T + at - q)
    return out


class Body:
    """Measures of one dressed person, to put the hands on the clothes and not inside."""
    holds = ""  # the hand that holds something, "l" or "r"

    def __init__(self, v, dressed):
        self.j = corps.joints(v)
        self.v = v
        self.size = np.ptp(v[:13380, 2]) / 1.72
        self.floor = v[:13380, 2].min()
        self.trunk = dressed
        self.wide = self.j["upperarm_l"][0][0]

    def around(self, z, d=0.03):
        q = self.trunk[np.abs(self.trunk[:, 2] - z) < d * self.size]
        return q if len(q) else self.trunk

    def front(self, z, x=0):
        q = self.around(z)
        q = q[np.abs(q[:, 0] - x) < 0.04 * self.size]
        return q[:, 1].min() if len(q) else self.around(z)[:, 1].min() * 0.6

    def back(self, z):
        return self.around(z)[:, 1].max()

    def side(self, z):
        return np.abs(self.around(z)[:, 0]).max()

    def lap(self, side):
        """How thick the thigh is above its bone once seated, trousers or skirt included: standing, it is its front."""
        a, c = self.j["thigh_" + side][0], self.j["calf_" + side][0]
        q = a + (c - a) * 0.6
        return q[1] - self.front(q[2], q[0])

    def eyes(self):
        return (self.v[14598:14670].mean(0) + self.v[14670:14742].mean(0)) / 2

    def solve(self, p):
        """`p`: bras (left, right), jambes, assis, penche, tourne, tete... Gives {bone: turn in the world}, and where the hips go."""
        j, s = self.j, self.size
        R, at = {}, {}
        J = {b: j[b][0] for b in BONES}
        sway = p.get("hanche", 0.0)  # weight on one leg: + to the left
        seat = p.get("assis")
        self.seated = bool(seat)
        R["pelvis"] = turn((0, 0, 1), p.get("bassin", 0.0)) @ turn((0, 1, 0), 0.07 * sway) @ turn((1, 0, 0), -0.16 if seat else 0)
        hips = J["pelvis"] + np.array([0.035 * sway * s, 0, -0.012 * abs(sway) * s])
        if seat:
            hips[2] = self.floor + seat + 0.085 * s
        at["pelvis"] = hips
        lean, twist, roll = p.get("penche", 0.0), p.get("tourne", 0.0), p.get("roule", 0.0)
        for k, b in enumerate(("spine_01", "spine_02", "spine_03")):
            up = turn((0, 0, 1), twist * (k + 1) / 3) @ turn((0, 1, 0), (roll - 0.09 * sway) * (k + 1) / 3 + 0.07 * sway * (k == 0) * 0.5) @ turn((1, 0, 0), lean * (k + 1) / 3)
            R[b] = turn((0, 0, 1), p.get("bassin", 0.0)) @ up
        yaw, nod, tilt = p.get("tete", (0, 0, 0))
        R["neck_01"] = R["spine_03"] @ turn((0, 0, 1), yaw * 0.4) @ turn((1, 0, 0), -lean * 0.5 + nod * 0.4)
        R["head"] = R["spine_03"] @ turn((0, 0, 1), yaw) @ turn((0, 1, 0), tilt) @ turn((1, 0, 0), -lean * 0.85 + nod)

        def place(b):
            q = PARENT[b]
            at[b] = at[q] + R[q] @ (J[b] - J[q])
            return at[b]

        for b in ("spine_01", "spine_02", "spine_03", "neck_01", "head"):
            place(b)
        for i, side in enumerate("lr"):
            out = 1 if side == "l" else -1
            self.arm(p["bras"][i], side, out, R, at, place)
            leg = {**{"ecart": 0.105, "avance": 0.0, "ouvre": 0.22}, **(p.get("jambes") or ({}, {}))[i]}
            a, b, c = "thigh_" + side, "calf_" + side, "foot_" + side
            root = place(a)
            goal = np.array([out * leg["ecart"] * s, -leg["avance"] * s, J[c][2]])
            if seat:
                goal[1] = root[1] - leg.get("avance", 0) * s - 0.44 * s
            pole = np.array([out * (0.35 if not seat else 0.2 + leg.get("genou", 0)), -1, 0.05 if not seat else 0.9])
            self.limb(a, b, root, goal, J[c], pole, np.array([0, -1.0, 0]), R, at)
            R[c] = turn((0, 0, 1), out * leg["ouvre"]) @ turn((1, 0, 0), 0)
            at[c] = at[b] + R[b] @ (J[c] - J[b])
        # Hips that sink with a wide stance, or a leg too short: never a foot in the air.
        return R, at["pelvis"] - J["pelvis"]

    def limb(self, a, b, root, goal, end0, pole1, pole0, R, at):
        J = {k: self.j[k][0] for k in (a, b)}
        up, low = np.linalg.norm(J[b] - J[a]), np.linalg.norm(end0 - J[b])
        d = goal - root
        n = np.clip(np.linalg.norm(d), abs(up - low) + 0.02, (up + low) * 0.998)
        d = unit(d)
        side = unit(pole1 - d * np.dot(pole1, d))
        k = (n * n + up * up - low * low) / (2 * n)
        joint = root + d * k + side * np.sqrt(max(0, up * up - k * k))
        end = root + d * n
        R[a] = aim(J[b] - J[a], pole0, joint - root, pole1)
        R[b] = aim(end0 - J[b], pole0, end - joint, pole1)
        at[b] = joint
        return end

    def arm(self, how, side, out, R, at, place):
        j, s = self.j, self.size
        name, *more = how if isinstance(how, tuple) else (how,)
        extra = more[0] if more else {}
        chest, hip = j["spine_03"][0][2], j["pelvis"][0][2]
        W = self.wide
        lift = 0.0
        # In the space of the still chest: where the wrist goes, where the elbow points, where the fingers and the palm look.
        if name == "repos":
            z = hip - 0.03 * s
            goal, pole = [out * (max(self.side(z), W) + 0.045 * s), -0.03 * s, z], [out * 0.35, 1, 0]
            fingers, palm = [out * -0.05, -0.12, -1], [-out, 0.15, 0]
        elif name == "poche":
            z = hip + 0.005 * s
            goal, pole = [out * (self.side(z) - 0.035 * s), -0.03 * s, z - 0.01 * s], [out * 0.8, 1, 0]
            fingers, palm = [out * -0.15, -0.35, -1], [-out, 0.1, 0]
        elif name in ("croise", "croise_dessus"):
            over = name == "croise_dessus"
            z = chest - (0.02 if over else 0.055) * s
            x = -out * 0.08 * W
            goal, pole = [x, self.front(z, x) - (0.085 if over else 0.045) * s, z + (0.03 if over else 0) * s], [out * 0.75, 0.1, -0.7]
            fingers, palm = [-out, 0.12 if over else 0.4, 0.25], [0, 1, 0.1]
        elif name == "dos":
            z = hip + 0.045 * s
            goal, pole = [out * 0.055 * s, self.back(z) + (0.05 if out > 0 else 0.03) * s, z], [out, 0.55, 0]
            fingers, palm = [-out, 0.1, -0.45], [0, 1, 0]
        elif name == "hanche":
            z = hip + 0.075 * s
            goal, pole = [out * (self.side(z) + 0.035 * s), 0.0, z + 0.01], [out, 0.55, 0]
            fingers, palm = [-out * 0.35, -1, -0.45], [-out, 0.3, -0.1]
        elif name == "ventre":
            z = hip + (max(0.05 * s, self.lap(side) + 0.06 * s) if self.seated else 0.05 * s)
            goal, pole = [out * 0.075 * s, self.front(z) - (0.055 if out > 0 else 0.04) * s, z], [out, 0.5, -0.2]
            fingers, palm = [-out, -0.15, -0.35], [0, 1, 0]
        elif name == "verre":
            z = chest - 0.07 * s + extra.get("haut", 0)
            goal, pole = [out * 0.7 * W, self.front(z) - 0.15 * s, z], [out * 0.5, 0.6, -0.8]
            fingers, palm = [-out * 0.55, -0.85, 0.12], [-out * 0.85, 0.5, 0]
        elif name == "eventail":
            z = chest + 0.06 * s
            goal, pole = [out * 0.62 * W, self.front(z) - 0.16 * s, z], [out * 0.6, 0.5, -0.8]
            fingers, palm = [-out * 0.9, -0.45, 0.1], [out * 0.3, 0.95, 0]
        elif name == "parle":
            z = chest - 0.03 * s
            goal, pole = [out * 1.05 * W, self.front(z) - 0.22 * s, z], [out * 0.5, 0.7, -0.8]
            fingers, palm = [-out * 0.1, -1, 0.35], [-out * 0.55, 0.25, 0.8]
        elif name == "menton":
            q = j["head"][0]
            goal, pole = [out * 0.045 * s, q[1] - 0.115 * s, q[2] - 0.085 * s], [out * 0.45, 0.2, -1]
            fingers, palm = [-out * 0.25, -0.1, 1], [0, 1, 0.1]
        elif name == "applaudit":
            # The right hand claps into the other one, a little higher and more upright: nobody claps like a mirror.
            # Fingers lean outwards: bent as they are, their tips meet when the palms do, and never go through.
            z, gap = chest + (0.035 if out > 0 else 0.05) * s, extra.get("ecart", 0.03)
            goal, pole = [out * (0.02 + gap) * s, self.front(z) - 0.2 * s, z], [out * 0.7, 0.3, -0.8]
            fingers, palm = [out * 0.16, -0.8, 0.6] if out > 0 else [out * 0.16, -0.6, 0.85], [-out, 0, 0]
        elif name == "bravo":
            goal, pole = [out * 1.25 * W, -0.12 * s, j["head"][0][2] + 0.3 * s], [out, -0.25, -0.2]
            fingers, palm = [out * 0.05, -0.05, 1], [0, -1, 0]
            lift = 0.3
        elif name == "cuisse":  # seated, hand on the thigh
            k, a = at_seat(self, side, at, R)
            if side == self.holds:  # on its edge, so that what it holds stays upright and out of the leg
                goal, pole = k + np.array([0, 0, 0.02]) * s, [out, 0.6, -0.1]
                fingers, palm = [-out * 0.3, -1, -0.05], [-out, 0.3, 0.15]
            else:
                goal, pole = k, [out, 0.6, -0.1]
                fingers, palm = [-out * 0.35, -1, -0.2], [0, 0.1, -1]
        elif name == "epaule":  # on the shoulder of someone beside, usually a child
            goal, pole = [out * extra.get("loin", 0.3), -0.1 * s, j["pelvis"][0][2] + extra.get("haut", 0.2)], [out * 0.6, 0.8, -0.4]
            fingers, palm = [out * 0.5, -0.7, -0.4], [0, 0.1, -1]
        elif name == "pousse":  # both hands on the top of a stick
            z = hip + 0.02 * s
            goal, pole = [out * 0.02 * s, self.front(z) - 0.2 * s, z + (0.03 if out > 0 else 0)], [out, 0.6, -0.2]
            fingers, palm = [-out * 0.5, -0.8, -0.5], [0, 0.35, -1]
        elif name == "filme":  # a phone in front of the eyes
            q = self.eyes()
            fingers, palm = np.array([-out, -0.1, 0.12]), np.array([0, 1, 0.05])
            goal, pole = q + np.array([out * 0.1, -0.36, -0.13]) * s, [out * 0.25, 0.3, -1]
        elif name == "tempe":  # « oh, il l'a ratée »
            fingers, palm = [-out * 0.3, 0.45, 0.85], [-out, 0, -0.35]
            goal, pole = self.eyes() + np.array([out * 0.105, 0.03, 0.0]) * s, [out, -0.35, -0.55]
            lift = 0.12
        elif name == "boit":  # the rim of the glass comes to the lips, bottom up
            T = turn((1, 0, 0), -0.75)
            fingers, palm = T @ [-out * 0.75, -0.6, 0], T @ [-out * 0.6, 0.75, 0]
            up = T @ [0, 0, 1]
            lips = self.eyes() + np.array([0, -0.045, -0.068]) * s
            goal, pole = lips - up * 0.06 * s - unit(fingers) * 0.107 * s - unit(palm) * 0.036 * s, [out * 0.8, -0.1, -0.7]
            lift = 0.06
        goal, pole, fingers, palm = (np.array(k, float) for k in (goal, pole, fingers, palm))
        c, u, l, h = ("%s_%s" % (b, side) for b in ("clavicle", "upperarm", "lowerarm", "hand"))
        T, base = R["spine_03"], at["spine_03"]
        if name != "cuisse":  # carried by the chest
            goal = base + T @ (goal - j["spine_03"][0])
            pole, fingers, palm = T @ pole, T @ fingers, T @ palm
        fall = 0.13 if name in ("repos", "poche", "dos", "ventre", "cuisse") else 0.05
        R[c] = T @ turn((0, 1, 0), out * (fall - lift))
        place(c)
        root = place(u)
        J = {k: j[k][0] for k in (c, u, l, h)}
        pole0 = np.array([0, 1.0, 0])
        self.limb(u, l, root, goal, J[h], pole, pole0, R, at)
        s_ = "_" + side
        along = unit(j["middle_01" + s_][0] - J[h])
        across = unit(j["index_01" + s_][0] - j["pinky_01" + s_][0])
        palm0 = np.cross(along, across) * (-1 if side == "r" else 1)
        want = aim(along, palm0, fingers, palm)
        # The forearm takes half of the turn of the hand, as the two bones of a real one do.
        d = unit(R[l] @ (J[h] - J[l]))
        rel = want @ R[l].T
        x = unit(np.cross(d, [0.3, 0.5, 0.8]))
        y = rel @ x
        y = unit(y - d * np.dot(y, d))
        a = np.arctan2(np.dot(np.cross(x, y), d), np.dot(x, y))
        R[l] = turn(d, a * 0.55) @ R[l]
        R[h] = want
        at[h] = at[l] + R[l] @ (J[h] - J[l])


def at_seat(b, side, at, R):
    """Above the thigh of someone seated, two thirds of the way to the knee."""
    out = 1 if side == "l" else -1
    hip = at["pelvis"] + R["pelvis"] @ (b.j["thigh_" + side][0] - b.j["pelvis"][0])
    return hip + np.array([out * 0.03, -0.27, 0]) * b.size + [0, 0, b.lap(side) + 0.045 * b.size], out


def follow(b, R, shift, q, w):
    """Skinning: where the points `q` go. `w`: weights on BONES."""
    J = {k: b.j[k][0] for k in BONES}
    at = {"pelvis": J["pelvis"] + shift}
    out = np.zeros_like(q)
    for i, k in enumerate(BONES):
        if k != "pelvis":
            at[k] = at[PARENT[k]] + R[PARENT[k]] @ (J[k] - J[PARENT[k]])
        out += w[:, i:i + 1] * ((q - J[k]) @ R[k].T + at[k])
    return out, at


def fold(w):
    """Weights on all the bones to weights on BONES: the fingers go with the hand, the toes with the foot."""
    names = corps.rig()[0]
    out = np.zeros((len(w), len(BONES)), np.float32)
    for i, n in enumerate(names):
        s = n[-2:]
        k = n if n in BONES else "hand" + s if n.startswith(FINGERS) else "foot" + s if n.startswith("ball") else "pelvis"
        out[:, BONES.index(k)] += w[:, i]
    return out
