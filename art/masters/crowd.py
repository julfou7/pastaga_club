"""The public of the back rows: the people of lib/gens.js, seated, photographed one by one from several sides. The game
shows these pictures on cards (lib/masters.js), where nobody could tell them from the real figures of the front rows.
run.py -- crowd.py, then run.py -- crowd.py mains for the same people who clap, hands together, half open, then open. Columns and rows of the picture: see `cells` in lib/masters.js."""
import bpy, gzip, json, math, os, sys, numpy as np
from mathutils import Matrix, Quaternion, Vector
P = "../../public/gens/"; b = gzip.decompress(open(P + "gens.bin", "rb").read()); n = int.from_bytes(b[:4], "little"); head = json.loads(b[4:4 + n]); at0 = 4 + n
def nums(q): return np.frombuffer(b, q[2], q[1], at0 + q[0])
WHO = ["marcel", "nadia", "gerard", "sylvie", "lucien", "aminata", "theo", "patrick", "ines", "karim", "moussa", "bruno", "rene", "mei", "manon", "leo"]
CLAP = "mains" in sys.argv
TURNS, POSES = [-70, -35, 0, 35, 70], ["applaudit1", "entre", "applaudit2"] if CLAP else ["assis1", "assis3"]
ARMS = {i for i, name in enumerate(head["bones"]) if name[:-1] in ("clavicle_", "upperarm_", "lowerarm_", "hand_")}
W, H, COLS = 160, 220, 16; ROWS = len(WHO) * len(TURNS) * len(POSES) // COLS; WIDE = 1.0; TALL = WIDE * H / W; FOOT = -.02   # metres of a card, from under the feet

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"
bpy.ops.preferences.addon_enable(module="cycles"); q = bpy.context.preferences.addons["cycles"].preferences; q.compute_device_type = "OPTIX"; q.get_devices(); sc.cycles.device = "GPU"
sc.render.film_transparent = True; sc.view_settings.view_transform = "Standard"; sc.cycles.samples = 32; sc.cycles.use_denoising = True; sc.render.use_persistent_data = True
sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes.get("Background") or w.node_tree.nodes.new("ShaderNodeBackground"); bg.inputs[0].default_value = (.55, .75, .85, 1); bg.inputs[1].default_value = .32
if not bg.outputs[0].links: w.node_tree.links.new(bg.outputs[0], w.node_tree.nodes.new("ShaderNodeOutputWorld").inputs[0])
def sun(way, power, color):
    l = bpy.data.lights.new("sun", "SUN"); l.energy, l.color, l.angle = power, color, .2; o = bpy.data.objects.new("sun", l); sc.collection.objects.link(o); o.rotation_euler = Vector(way).to_track_quat("-Z", "Y").to_euler()
# The figures look towards +z of the game, which is -y here. The court shines in front of them, the roof above.
sun((0, 1, -.35), 2.0, (1, .95, .86)); sun((.3, .2, -1), 1.3, (.8, .93, 1)); sun((-.4, -1, -.7), .8, (.5, .85, 1))
m = bpy.data.materials.new("people"); m.use_nodes = True; T = m.node_tree; T.nodes.clear(); t = T.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.abspath(P + "gens.webp")); s = T.nodes.new("ShaderNodeBsdfPrincipled"); s.inputs["Roughness"].default_value = .8; s.inputs["Specular IOR Level"].default_value = .2
o_ = T.nodes.new("ShaderNodeOutputMaterial"); T.links.new(t.outputs[0], s.inputs[0]); T.links.new(t.outputs[1], s.inputs["Alpha"]); T.links.new(s.outputs[0], o_.inputs[0])
names, parents = head["bones"], head["parents"]
def between(poses):
    """Half way between the two hands together and apart, as the game turns the arms from one to the other."""
    a, b = (np.array(poses[k]["q"]).reshape(-1, 4) for k in ("applaudit1", "applaudit2")); b = np.where((a * b).sum(1, keepdims=True) < 0, -b, b); q = a + b
    return {**poses["applaudit1"], "q": (q / np.linalg.norm(q, axis=1, keepdims=True)).ravel().tolist()}
def figure(who, pose):
    one = head["people"][who]; part = one["levels"][0]; arms = between(one["poses"]) if pose == "entre" else one["poses"][pose]; pose = one["poses"]["assis1"] if CLAP else arms; J = [Vector(j) for j in one["joints"]]; G = []
    for k, j in enumerate(J):
        x, y, z, w_ = (arms if k in ARMS else pose)["q"][4 * k:4 * k + 4]; own = Quaternion((w_, x, y, z)).to_matrix().to_4x4(); up = parents[k]
        G.append(G[up] @ Matrix.Translation(j - J[up]) @ own if up >= 0 else Matrix.Translation(j + Vector(pose["at"])) @ own)
    M = np.array([np.array(g @ Matrix.Translation(-j)) for g, j in zip(G, J)] + [np.eye(4)])
    p = np.array(part["from"]) + nums(part["p"]).reshape(-1, 3) / 65535 * np.array(part["span"]); j = nums(part["j"]).reshape(-1, 4); w_ = nums(part["w"]).reshape(-1, 4) / 255; w_ = w_ / w_.sum(1, keepdims=True)
    ph = np.c_[p, np.ones(len(p))]; p = np.einsum("vk,vkab,vb->va", w_, M[j], ph)[:, :3]; tri = nums(part["i"]).reshape(-1, 3); uv = nums(part["uv"]).reshape(-1, 2) / 65535
    me = bpy.data.meshes.new(who); me.from_pydata(np.c_[p[:, 0], -p[:, 2], p[:, 1]].tolist(), [], tri.tolist()); l = me.uv_layers.new(); l.data.foreach_set("uv", uv[tri.ravel()].astype(np.float32).ravel()); me.shade_smooth(); me.materials.append(m)
    ob = bpy.data.objects.new(who, me); sc.collection.objects.link(ob); return ob
c = bpy.data.cameras.new("eye"); c.type, c.ortho_scale, c.sensor_fit = "ORTHO", TALL, "VERTICAL"; eye = bpy.data.objects.new("eye", c); sc.collection.objects.link(eye); sc.camera = eye
sheet = np.zeros((ROWS * H, COLS * W, 4), np.float32); os.makedirs("out", exist_ok=True); shot = os.path.abspath("out/one.png"); n = 0; low = 9
for who in WHO:
    for pose in POSES:
        ob = figure(who, pose); z = np.array([v.co.z for v in ob.data.vertices]); y = np.array([v.co.y for v in ob.data.vertices]); print(who, pose, "z", z.min().round(2), z.max().round(2), "y", y.min().round(2), y.max().round(2))
        for turn in TURNS:
            # `turn` above 0: seen from their left.
            a = math.radians(turn); way = Vector((math.sin(a), -math.cos(a), .12)).normalized(); mid = Vector((0, -.12, FOOT + TALL / 2)); eye.location = mid + way * 6; eye.rotation_euler = (-way).to_track_quat("-Z", "Y").to_euler()
            sc.render.filepath = shot; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(shot, check_existing=False); px = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(px); bpy.data.images.remove(im)
            r, k = divmod(n, COLS); sheet[(ROWS - 1 - r) * H:(ROWS - r) * H, k * W:(k + 1) * W] = px.reshape(H, W, 4); n += 1
        bpy.data.objects.remove(ob)
im = bpy.data.images.new("sheet", COLS * W, ROWS * H, alpha=True); im.pixels.foreach_set(sheet.ravel()); im.filepath_raw = os.path.abspath("out/mains.png" if CLAP else "out/public.png"); im.file_format = "PNG"; im.save(); os.remove(shot); print("cells", n)
