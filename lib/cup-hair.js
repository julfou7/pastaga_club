import * as T from "three";
import { strand } from "./cup-lock.mjs";

// One draw call and a single reusable strand buffer for the active rival.
export function hairOf() {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(strand[0].map(n => n / 1000), 3));
  geo.setIndex(strand[1]);
  geo.computeVertexNormals();
  const mesh = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: 0.87 }), 96);
  mesh.frustumCulled = false;
  const lock = new T.Object3D();
  function style({detail: {cut, colour}, width, volume}) {
    mesh.visible = true;
    mesh.scale.set(1 + width / 100, 1 + volume / 280, 1);
    let n = 0;
    function add(x,y,z,w,h,d,rx = 0,ry = 0,rz = 0) {
      lock.position.set(x/1000,y/1000,z/1000);
      lock.scale.set(w/1000,h/1000,d/1000);
      lock.rotation.set(rx,ry,rz,"YXZ");
      lock.updateMatrix();
      mesh.setMatrixAt(n,lock.matrix);
      mesh.setColorAt(n,new T.Color(colour).multiplyScalar(0.64 + 0.18 * (n%5)));
      n++;
    }
    const curl = cut === "curl", short = cut === "crop" || cut === "grey";
    const bob = cut === "bob", high = cut === "high";
    add(0,64,-75,83,72,94);
    for (let j=0; j<24; j++) {
      const a = j*Math.PI/12, f = Math.cos(a), s = Math.sin(a);
      const back = 1 - Math.max(f,0);
      const length = back * (bob ? 69 : short ? 19 : 32);
      const rise = (short ? 90 : 83) + 4*Math.sin(j*11) - 9*s;
      add((short?65:73)*s,rise-length,-76+(short?70:80)*f,17,42+length,short?15:21,-0.14,a,0.07);
      if (curl) add(89*s,77-length+9*Math.sin(j*7),-76+95*f,22,26,23,0,a);
    }
    for (let j=-8; j<=8; j++) {
      const side = cut === "side" || cut === "wave";
      const h = 111-j*j*0.63 + (side ? 15-j*1.7 : 0);
      add(j*9,h,-67,17,95-Math.abs(j)*4,short?21:30,1.48,side?0.26:0,0);
      if (!short && !curl) {
        const part = j < -4 ? -1 : 1;
        add(j*8,94+Math.abs(j)*2+6*Math.sin(j*8),-4-j*j*.36,
          11,38,11,0.21,0,part*(side ? 1.1 : 0.61));
      }
      if (curl) add(j*10,128-j*j*.48+8*Math.sin(j*7),-39,26,27,37,0,j,0.4);
    }
    if (high) for (let j=-4;j<=4;j++) add(j*7,152,-127,20,59,39,0.7,0,j*0.09);
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  return {mesh,style};
}
