import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const canvas = document.querySelector("#scene");
const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(35, 1, .1, 100);
cam.position.set(0, 3.2, 10); cam.lookAt(0, 1.7, 0);
scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(3, 6, 4); scene.add(sun);
const world = new THREE.Group(); scene.add(world);

const mat = c => new THREE.MeshStandardMaterial({ color: c, flatShading: true });
const mesh = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); return m; };
const loader = new GLTFLoader(), cache = {};
// try models/x.glb, otherwise use the homemade one
const model = name => cache[name] ||= loader.loadAsync(`models/${name}.glb`).then(g => g.scene).catch(() => null);

function fit(obj, h) {
  const b = new THREE.Box3().setFromObject(obj), s = h / (b.max.y - b.min.y);
  obj.scale.setScalar(s); obj.position.y = -b.min.y * s;
  return new THREE.Group().add(obj);
}

function pine(style) {
  const g = new THREE.Group(), w = style ? .7 : 1;
  g.add(mesh(new THREE.CylinderGeometry(.2, .25, .7), "#6b4a2f", 0, .35));
  [[1.5, 1.2], [1.2, 2], [.85, 2.8]].forEach(([rad, y]) => g.add(mesh(new THREE.ConeGeometry(rad * w, 1.4, 9), "#2e6b45", 0, y)));
  g.add(mesh(new THREE.OctahedronGeometry(.22), "#ffd966", 0, 3.65));
  for (let i = 0; i < 18; i++) {
    const y = .8 + i * .14, a = i * 2.4, rad = (1.45 - i * .068) * w;
    g.add(mesh(new THREE.SphereGeometry(.08), i % 2 ? "#e74c3c" : "#ffd966", Math.cos(a) * rad, y, Math.sin(a) * rad));
  }
  return g;
}

function box(kind, color) {
  const g = new THREE.Group();
  const geo = kind == 1 ? new THREE.CylinderGeometry(.3, .3, .5, 16) : new THREE.BoxGeometry(kind == 2 ? .9 : .55, kind == 2 ? .35 : .55, .55);
  const h = kind == 2 ? .35 : kind == 1 ? .5 : .55;
  g.add(mesh(geo, color, 0, h / 2));
  g.add(mesh(new THREE.BoxGeometry(.1, h + .02, .62), "#fff5d6", 0, h / 2));
  g.add(mesh(new THREE.TorusGeometry(.1, .035, 6, 12), "#fff5d6", 0, h + .08));
  return g;
}

let version = 0;
export async function draw(style, gifts, onPick) {
  const v = ++version;
  const tree = await model("tree" + (style + 1));
  const boxes = await Promise.all(gifts.map(g => model("present" + (g.present + 1))));
  if (v !== version) return; // stale
  world.clear();
  world.add(tree ? fit(tree.clone(), 3.9) : pine(style));
  gifts.forEach((g, i) => {
    let b;
    if (boxes[i]) {
      const c = boxes[i].clone();
      // tint, textures stay
      c.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(g.color); } });
      b = fit(c, .6);
    } else b = box(g.present, g.color);
    const a = i * 2.4, rad = 1.5 + (i % 3) * .4;
    b.position.set(Math.sin(a) * rad, 0, Math.abs(Math.cos(a)) * rad);
    b.userData.i = i;
    world.add(b);
  });
  canvas.onclick = e => {
    const rect = canvas.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, 1 - (e.clientY - rect.top) / rect.height * 2), cam);
    let o = ray.intersectObjects(world.children, true)[0]?.object;
    while (o && o.userData.i === undefined) o = o.parent;
    if (o) onPick(o.userData.i);
  };
}

r.setAnimationLoop(t => {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== w || canvas.height !== h) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  world.rotation.y = Math.sin(t / 4000) * .25;
  r.render(scene, cam);
});
