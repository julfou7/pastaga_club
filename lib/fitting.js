import {readyPrint} from "./sponsor-print.js";
// A small studio using the actual thrower, without the court, crowd or game clock.
import * as T from "three";
import { createThrower } from "./lanceur.js";
import { figureOf } from "./people.mjs";

export function fitting(canvas) {
  const engine = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  white.needsUpdate = true;
  const site = {
    lights(target) {
      const key = new T.DirectionalLight(0xfff1dc, 2.1);
      key.position.set(-3, 5, -4);
      target.add(key, new T.HemisphereLight(0xfffaff, 0xded7c5, 2.05));
    },
  };
  const daylight = {
    ground: { value: white },
    corner: { value: new T.Vector3(1, 1, 2) },
    gap: { value: new T.Vector2(0, 1) },
    court: { value: new T.Matrix4() },
    sunWay: { value: new T.Vector3(-3, 5, -4).normalize() },
  };
  const actor = createThrower({ engine, site, daylight, env: null, lite: true, next: (f) => setTimeout(f), spare: () => 25 });
  const cam = new T.PerspectiveCamera(20, 1, 0.05, 25);
  const loaded = actor.load();
  let version = 0;
  return {
    async show(perso, back, zoom) {
      const id = ++version;
      const { name, tint, look } = figureOf(perso);
      await Promise.all([loaded,readyPrint(perso)]);
      if (version !== id) return;
      actor.invite([name]);
      actor.groom([{ name, look }]);
      const end = Date.now() + 120000;
      while (!actor.has(name, look)) {
        if (version !== id) return;
        if (Date.now() > end) throw Error("Modèle indisponible");
        for (let i = 0; i < 10; i++) actor.prepare(cam, false);
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      if (version !== id) return;
      const w = canvas.clientWidth || 320,
        h = canvas.clientHeight || 480;
      engine.setPixelRatio(Math.min(2, devicePixelRatio));
      engine.setSize(w, h, false);
      cam.aspect = w / h;
      const height = look.height / 100;
      const y = zoom ? height - 0.32 : height / 2;
      const span = zoom ? Math.max(0.9, 0.78 / cam.aspect) : Math.max(height + 0.26, 1.1 / cam.aspect);
      cam.position.set(0, y, -6);
      cam.lookAt(0, y, 0);
      cam.fov = (360 / Math.PI) * Math.atan(span / 12);
      cam.updateProjectionMatrix();
      actor.dress(0, name, tint, "", look);
      actor.pose("tire", -3, back ? Math.PI - 0.16 : 0.16, 0, null, 0, 0, true);
      if(zoom==="shoe")actor.shoeView(cam,!back);
      actor.draw(cam, { turn: 0, behind: back });
      return true;
    },
    dispose() {
      version++;
      actor.dispose();
      white.dispose();
      engine.dispose();
    },
  };
}
