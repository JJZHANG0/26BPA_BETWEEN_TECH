import * as THREE from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {modelURL} from '../lib/product.js';

let asset;
function getModel() {
  asset ??= new GLTFLoader().loadAsync(modelURL.href).catch(error => {asset = null; throw error});
  return asset;
}
const whiteMaterials = {
  Strap:[.73,.715,.685], InnerTexture:[.63,.62,.60], Housing:[.55,.54,.52],
  Bezel:[.63,.61,.58], Etching:[.22,.22,.22],
};

export async function createStudio(host, canvas) {
  const {scene:source} = await getModel();
  const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
  renderer.setClearColor(0,0);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = .94;

  const scene = new THREE.Scene();
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const lighting = pmrem.fromScene(room,.04);
  scene.environment = lighting.texture;
  scene.environmentIntensity = .70;
  pmrem.dispose();
  room.dispose();
  scene.add(new THREE.HemisphereLight(0xfff8f0,0xb7c1d4,.65));
  for (const [pos, strength] of [[[-3,6,4],2.15],[[3,4,-3],1.65],[[3,1,4],.62]]) {
    const lamp = new THREE.DirectionalLight(0xfffcf7,strength);
    lamp.position.set(...pos);
    scene.add(lamp);
  }

  const model = source.clone(true);
  // Clone once per unique material so different viewer instances never mutate each other.
  const materials = new Map();
  function instance(material) {
    if (!materials.has(material)) materials.set(material,material.clone());
    return materials.get(material);
  }
  model.traverse(node => {
    if (node.isMesh) node.material = Array.isArray(node.material) ? node.material.map(instance) : instance(node.material);
  });
  scene.add(model);
  const camera = new THREE.OrthographicCamera(-2,2,2,-2,.01,100);
  const box = new THREE.Box3().setFromObject(model);
  box.getCenter(model.position).negate();
  const pivot = new THREE.Group();
  scene.add(pivot);
  pivot.add(model);
  const span = box.getSize(new THREE.Vector3()).x * 1.16;
  const lights = [];
  for (const [side,name] of [['self','Emitter'], ['partner','PartnerEmitter']]) {
    const material = [...materials.values()].find(mat => mat.name === name);
    if (material) {
      material.toneMapped=false;
      lights.push({side, material, color:new THREE.Color()});
    }
  }
  let viewedDial;
  function faceDial(side) {
    const target = side === 'partner' ? Math.PI : 0;
    // Take the shortest route from any freely dragged camera position.
    const delta = target - smoothYaw;
    yaw = smoothYaw + Math.atan2(Math.sin(delta), Math.cos(delta));
    pitch = 0;
    elapsed = 0;
    lastInput = performance.now();
  }
  const targets = new Map();
  let yaw=0, pitch=0, smoothYaw=0, smoothPitch=0, lastInput=0, elapsed=0;
  let frame=0, previous=0, visible=false, held=false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const basePitch = Math.atan2(4.25, Math.hypot(2.35,5.8));
  const baseYaw = Math.atan2(2.35,5.8);

  function draw(time) {
    frame=0;
    if (!visible || document.hidden) return;
    if (time-previous<32 && !reduced.matches) {frame=requestAnimationFrame(draw);return}
    const dt=Math.min((time-previous)/1000,.08);
    previous=time;
    const still=reduced.matches || document.documentElement.classList.contains('motion-paused');
    if (!held && time-lastInput>2100 && !still) elapsed+=dt;
    const ease=still ? 1 : 1-Math.exp(-15*dt);
    smoothYaw+=(yaw-smoothYaw)*ease;
    smoothPitch+=(pitch-smoothPitch)*ease;
    const a=baseYaw+smoothYaw+(reduced.matches ? 0 : .19*Math.sin(elapsed*.26));
    const b=basePitch+smoothPitch;
    camera.position.set(9*Math.sin(a)*Math.cos(b),9*Math.sin(b),9*Math.cos(a)*Math.cos(b));
    camera.up.set(0,1,0);
    camera.lookAt(0,0,0);
    camera.rotateZ(-Math.PI/6);
    for (const [mat,color] of targets) mat.color.lerp(color,ease);
    for (const {material,color} of lights) {
      material.emissive.lerp(color,ease);
      material.color.copy(material.emissive).multiplyScalar(.08);
      material.emissiveIntensity = still ? .87 : .83+.17*Math.sin(time*.00185);
    }
    renderer.render(scene,camera);
    if (!still) frame=requestAnimationFrame(draw);
  }
  function requestDraw() {
    if (visible && !document.hidden && !frame) frame=requestAnimationFrame(draw);
  }
  function resize() {
    const width=host.clientWidth, height=host.clientHeight;
    if (!width || !height) return;
    const half=span/2;
    camera.left=-half;camera.right=half;camera.top=half*height/width;camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    requestDraw();
  }
  const resizeObserver=new ResizeObserver(resize);
  resizeObserver.observe(host);
  const seen=new IntersectionObserver(([entry]) => {
    visible=entry.isIntersecting;
    requestDraw();
  });
  seen.observe(host);
  document.addEventListener('visibilitychange',requestDraw);
  reduced.addEventListener('change',requestDraw);
  resize();
  document.addEventListener('studio-motion',requestDraw);
  return {
    update({dial,signals,finish}, first=false) {
      if (viewedDial !== dial) {
        faceDial(dial);
        viewedDial = dial;
        if (first) smoothYaw=yaw;
      }
      for (const {side,material,color} of lights) {
        color.set(signals[side].color);
        if (first) material.emissive.copy(color);
      }
      for (const [original, mat] of materials) {
        if (!whiteMaterials[mat.name]) continue;
        const color=finish.id==='white' ? new THREE.Color(...whiteMaterials[mat.name]) : original.color;
        targets.set(mat,color);
        if (first) mat.color.copy(color);
      }
      requestDraw();
    },
    drag(dx,dy) {
      yaw-=dx*.01;
      pitch=THREE.MathUtils.clamp(pitch+dy*.008,-1.42-basePitch,1.42-basePitch);
      lastInput=performance.now();requestDraw();
    },
    hold(value) {held=value;lastInput=performance.now()},
    reset() {faceDial(viewedDial);requestDraw()},
    dispose() {
      seen.disconnect();resizeObserver.disconnect();cancelAnimationFrame(frame);
      document.removeEventListener('studio-motion',requestDraw);
      document.removeEventListener('visibilitychange',requestDraw);
      reduced.removeEventListener('change',requestDraw);
      for(const mat of materials.values()) mat.dispose();
      lighting.dispose();renderer.dispose();
    }
  };
}
