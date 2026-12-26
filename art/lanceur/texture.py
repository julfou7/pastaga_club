"""Outils pour peindre des textures point par point : où tombe chaque point de l'image sur le maillage, flou, remplissage,
et passage d'une hauteur (en mètres) à la carte de relief que lit three.js."""
import os
import numpy as np
from PIL import Image


class Toile:
    """Une image de N points de côté, posée sur les triangles `f` (points `v`, places dans l'image `uv`)."""

    def __init__(self, v, f, uv, n, N):
        self.N, self.f = N, f
        self.tri = np.full(N * N, -1, np.int32)
        bary = np.zeros((N * N, 3), np.float32)
        q = np.stack([uv[:, 0] * N - 0.5, (1 - uv[:, 1]) * N - 0.5], -1)[f]
        lo, hi = np.floor(q.min(1)).astype(int), np.ceil(q.max(1)).astype(int)
        lo, hi = np.maximum(lo, 0), np.minimum(hi, N - 1)
        a = q[:, 0]
        e1, e2 = q[:, 1] - a, q[:, 2] - a
        det = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
        for k in np.flatnonzero(np.abs(det) > 1e-9):
            x, y = np.meshgrid(np.arange(lo[k, 0], hi[k, 0] + 1), np.arange(lo[k, 1], hi[k, 1] + 1))
            dx, dy = x - a[k, 0], y - a[k, 1]
            b1 = (dx * e2[k, 1] - dy * e2[k, 0]) / det[k]
            b2 = (dy * e1[k, 0] - dx * e1[k, 1]) / det[k]
            b0 = 1 - b1 - b2
            m = (b0 > -0.02) & (b1 > -0.02) & (b2 > -0.02)
            at = y[m] * N + x[m]
            self.tri[at] = k
            bary[at] = np.stack([b0[m], b1[m], b2[m]], -1)
        self.ou = np.flatnonzero(self.tri >= 0)  # les points de l'image qui servent
        self.t = self.tri[self.ou]
        self.b = np.clip(bary[self.ou], 0, 1)
        self.b /= self.b.sum(1, keepdims=True)
        self.masque = (self.tri >= 0).reshape(N, N)
        # La place et la normale de chaque point, sur une surface arrondie
        p = self.donner(v)
        nn = self.donner(n)
        nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
        rond = np.zeros_like(p)
        for i in range(3):
            vi, ni = v[f[self.t, i]], n[f[self.t, i]]
            rond += self.b[:, i:i + 1] * (p - ((p - vi) * ni).sum(1, keepdims=True) * ni)
        self.P, self.n = (0.3 * p + 0.7 * rond).astype(np.float32), nn.astype(np.float32)
        # De combien l'image avance par mètre, dans chaque direction
        A = v[f]
        U = uv[f]
        E1, E2 = A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]
        u1, u2 = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]
        d = u1[:, 0] * u2[:, 1] - u1[:, 1] * u2[:, 0]
        d = np.where(np.abs(d) < 1e-14, 1e-14, d)[:, None]
        Pu, Pv = (E1 * u2[:, 1:] - E2 * u1[:, 1:]) / d, (E2 * u1[:, :1] - E1 * u2[:, :1]) / d
        nt = np.cross(Pu, Pv)
        aire = np.maximum((nt * nt).sum(1, keepdims=True), 1e-20)
        self.gu, self.gv = np.cross(Pv, nt) / aire, np.cross(nt, Pu) / aire
        self.echelle = np.maximum(np.linalg.norm(self.gu, axis=1), np.linalg.norm(self.gv, axis=1))[self.t]

    def donner(self, a):
        """Une valeur donnée aux points du maillage, en chaque point de l'image."""
        a = np.asarray(a)
        k = self.f[self.t]
        b = self.b if a.ndim > 1 else self.b
        if a.ndim == 1:
            return (a[k] * b).sum(1)
        return (a[k] * b[:, :, None]).sum(1)

    def image(self, x, fond=0.0):
        """De la liste de points à l'image entière."""
        x = np.asarray(x)
        out = np.full((self.N * self.N,) + x.shape[1:], fond, np.float32)
        out[self.ou] = x
        return out.reshape((self.N, self.N) + x.shape[1:])

    def pleine(self, x):
        """La même, sans trou : les bords débordent, pour que rien ne se voie aux coutures."""
        return remplir(self.image(x), self.masque)

    def relief(self, h, force=1.0):
        """La carte de relief d'une hauteur `h` (mètres, un nombre par point)."""
        im = self.pleine(h)
        dx = (np.roll(im, -1, 1) - np.roll(im, 1, 1)) / 2 * self.N
        dy = -(np.roll(im, -1, 0) - np.roll(im, 1, 0)) / 2 * self.N
        e = self.echelle * force
        n = np.stack([-dx.ravel()[self.ou] * e, -dy.ravel()[self.ou] * e, np.ones(len(self.ou))], -1)
        return n / np.linalg.norm(n, axis=1, keepdims=True)

    def vers(self, d, k=None):
        """La direction `d` (dans l'espace) vue dans l'image : de combien de points on avance par mètre."""
        t = self.t if k is None else self.t[k]
        return np.stack([(self.gu[t] * d).sum(1) * self.N, -(self.gv[t] * d).sum(1) * self.N], -1)

    def xy(self, k):
        return np.stack([self.ou[k] % self.N, self.ou[k] // self.N], -1).astype(float)


def flou(im, r):
    """Un flou rond de rayon `r` points, en trois passes."""
    if r < 0.5:
        return im
    k = max(1, int(round(r * 0.95)))
    for _ in range(3):
        for axe in (0, 1):
            pad = [(0, 0)] * im.ndim
            pad[axe] = (k + 1, k)
            c = np.cumsum(np.pad(im, pad, mode="edge").astype(np.float64), axis=axe)
            a = np.take(c, np.arange(2 * k + 1, c.shape[axe]), axis=axe)
            b = np.take(c, np.arange(0, c.shape[axe] - 2 * k - 1), axis=axe)
            im = ((a - b) / (2 * k + 1)).astype(np.float32)
    return im


def flou_dans(im, masque, r):
    """Le même, sans mélanger avec le vide autour."""
    m = masque.astype(np.float32)
    if im.ndim == 3:
        m = m[..., None]
    return flou(im * m, r) / np.maximum(flou(np.broadcast_to(m, im.shape).copy(), r), 1e-4)


def remplir(im, masque):
    """Étend l'image là où il n'y a rien, de proche en proche."""
    x = im if im.ndim == 3 else im[..., None]
    m = masque.astype(np.float32)[..., None]
    x = x * m
    niveaux = []
    while x.shape[0] > 1:
        niveaux.append((x, m))
        h = x.shape[0] // 2
        x = x.reshape(h, 2, h, 2, -1).sum((1, 3))
        m = m.reshape(h, 2, h, 2, 1).sum((1, 3))
        x, m = x / np.maximum(m, 1e-6), (m > 0).astype(np.float32)
        x = x * m
    bas = x
    for x, m in reversed(niveaux):
        haut = np.repeat(np.repeat(bas, 2, 0), 2, 1)
        bas = x * m + haut * (1 - m)
    return bas if im.ndim == 3 else bas[..., 0]


def lire(chemin):
    return np.asarray(Image.open(chemin).convert("RGB"), np.float32) / 255


def cueillir(im, uv):
    """Lit une image aux places `uv`."""
    h, w = im.shape[:2]
    x, y = np.clip(uv[:, 0] * w - 0.5, 0, w - 1.001), np.clip((1 - uv[:, 1]) * h - 0.5, 0, h - 1.001)
    i, j = x.astype(int), y.astype(int)
    a, b = (x - i)[:, None], (y - j)[:, None]
    if im.ndim == 2:
        a, b = a[:, 0], b[:, 0]
    return (im[j, i] * (1 - a) + im[j, i + 1] * a) * (1 - b) + (im[j + 1, i] * (1 - a) + im[j + 1, i + 1] * a) * b


def ecrire(chemin, im):
    os.makedirs(os.path.dirname(chemin) or ".", exist_ok=True)
    Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8)).save(chemin)


def normales(v, f, soude=None):
    """Les normales arrondies. `soude` : un numéro par point, commun à ceux qui sont au même endroit."""
    k = np.arange(len(v)) if soude is None else soude
    A = v[f]
    c = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0])
    # Chaque coin pèse selon son angle, comme le ferait un logiciel de 3D
    out = np.zeros((k.max() + 1, 3))
    u = c / np.maximum(np.linalg.norm(c, axis=1, keepdims=True), 1e-12)
    for i in range(3):
        a, b = A[:, (i + 1) % 3] - A[:, i], A[:, (i + 2) % 3] - A[:, i]
        w = np.arccos(np.clip((a * b).sum(1) / np.maximum(np.linalg.norm(a, axis=1) * np.linalg.norm(b, axis=1), 1e-12), -1, 1))
        np.add.at(out, k[f[:, i]], u * w[:, None])
    out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)
    return out[k]


def bruit_blanc(N, graine, r0, r1=None):
    """Un grain dont la taille est entre `r0` et `r1` points, de moyenne nulle, d'écart 1."""
    x = np.random.default_rng(graine).normal(size=(N, N)).astype(np.float32)
    f = np.hypot(np.fft.fftfreq(N)[:, None], np.fft.rfftfreq(N)[None])
    a = np.exp(-((f * r0 * 2.2) ** 2))
    if r1:
        a = a - np.exp(-((f * r1 * 2.2) ** 2))
    y = np.fft.irfft2(np.fft.rfft2(x) * a, (N, N)).astype(np.float32)
    return (y - y.mean()) / y.std()
