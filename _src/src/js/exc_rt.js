// A videók kotrójának (exc3d.js) oldalnézeti képe futás közben, tetszőleges pózban – ha egy pózhoz nincs előre elkészített kép (img/exc/).
// rtSprite(kulcs, { f, h, phi, load, nb }) → [w, h, tipX, tipY, gy, ppu, url] vagy null (ha nincs WebGL). A képek kulcs szerint tárolódnak.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildExcavator2, poseExcavator2 } from './exc3d.js';
const ZMAX = 6.6, ZMIN = -2.1, YTOP = 4.4, YBOT = -5.2, PPU = 72, cache = new Map();
let R = null, dead = false;
function init() {
  const cv = document.createElement('canvas'), renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setClearColor(0x000000, 0); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight(0xdde8ff, 0x7a6a55, 0.75)); const sun = new THREE.DirectionalLight(0xfff0d8, 2.6); sun.position.set(7, 9, 4); scene.add(sun);
  const ex = buildExcavator2({}); scene.add(ex);
  const cam = new THREE.OrthographicCamera(-ZMAX, -ZMIN, YTOP, YBOT, 0.1, 50); cam.position.set(12, 0, 0); cam.lookAt(0, 0, 0);
  const W = Math.round((ZMAX - ZMIN) * PPU), H = Math.round((YTOP - YBOT) * PPU); renderer.setSize(W, H, false);
  const c2 = document.createElement('canvas'); c2.width = W; c2.height = H;
  return { cv, renderer, scene, ex, cam, W, H, c2, g: c2.getContext('2d', { willReadFrequently: true }) };
}
export function rtSprite(key, { f, h, phi = -100, load = 0.5, nb = false }) {
  if (cache.has(key)) return cache.get(key);
  if (dead) return null;
  try {
    if (!R) R = init();
    const { cv, renderer, scene, ex, cam, W, H, c2, g } = R;
    ex.userData.bucket.visible = !nb; ex.userData.link2a.visible = ex.userData.link2b.visible = !nb;
    poseExcavator2(ex, { f, h, phi, slew: 0, load: nb ? 0 : load }); renderer.render(scene, cam);
    g.clearRect(0, 0, W, H); g.drawImage(cv, 0, 0); const d = g.getImageData(0, 0, W, H).data;
    let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) throw new Error('empty');
    x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3); x1 = Math.min(W - 1, x1 + 3); y1 = Math.min(H - 1, y1 + 3);
    const c3 = document.createElement('canvas'); c3.width = x1 - x0 + 1; c3.height = y1 - y0 + 1; c3.getContext('2d').drawImage(c2, -x0, -y0);
    const m = [c3.width, c3.height, (ZMAX - f) * PPU - x0, (YTOP - h) * PPU - y0, YTOP * PPU - y0, PPU, c3.toDataURL('image/png')];
    if (cache.size > 500) cache.delete(cache.keys().next().value);
    cache.set(key, m); return m;
  } catch (e) { dead = true; return null; }
}
