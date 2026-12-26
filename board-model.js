import * as THREE from './assets/vendor/three/three.module.min.js';

const graphite = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.55 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.95 });
const buckle = new THREE.MeshStandardMaterial({ color: 0x545860, metalness: 0.3, roughness: 0.36 });
const steel = new THREE.MeshStandardMaterial({ color: 0xc5c8c8, metalness: 0.45 });
const orange = new THREE.MeshStandardMaterial({ color: 0xfa481b });

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  part.castShadow = true;
  part.receiveShadow = true;
  parent.add(part);
  return part;
}

// All dimensions are in centimetres. +Y points to the nose, +Z toward the rider.
function profile(y) {
  const distance = Math.abs(y);
  const tip = Math.max(0, (distance - 62) / 16);
  const waist = 12.8 + 2.5 * Math.min(distance / 62, 1) ** 2;
  const halfWidth = waist * Math.max(0, 1 - tip ** 2.45) ** (1 / 2.45);
  const camber = 0.55 * Math.max(0, 1 - (distance / 57) ** 2);
  return { halfWidth, height: camber + 5.4 * tip ** 2.2 };
}

function deckGeometry() {
  const vertices = [];
  const uv = [];
  const indices = [];
  const geometry = new THREE.BufferGeometry();
  // Smaller steps at both ends give the upturned tips a smooth silhouette.
  const stations = Array.from({ length: 181 }, (_, i) => {
    const y = 78 * Math.sin(Math.PI * (i / 180 - 0.5));
    return { y, ...profile(y) };
  });

  function strip(material, edgeA, edgeB, flip = false) {
    const start = indices.length;
    stations.forEach(({ y, halfWidth, height }, i) => {
      const offset = vertices.length / 3;
      for (const [side, depth] of [edgeA, edgeB]) {
        const x = side * halfWidth;
        vertices.push(x, y, height + depth);
        uv.push(0.5 + (flip ? -x : x) / 32, 0.5 + y / 156);
      }
      if (i > 0) indices.push(offset - 2, offset - 1, offset, offset, offset - 1, offset + 1);
    });
    geometry.addGroup(start, indices.length - start, material);
  }

  strip(0, [-0.98, 0], [0.98, 0]);
  strip(2, [-1, -0.08], [-0.98, 0]);
  strip(2, [0.98, 0], [1, -0.08]);
  strip(1, [1, -1.1], [-1, -1.1], true);
  for (const side of [-1, 1]) {
    strip(2, [side, -0.08], [side, -0.86]);
    strip(3, [side, -0.86], [side, -1.1]);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function roundedPlate(width, length, radius, thickness) {
  const shape = new THREE.Shape();
  const x = width / 2;
  const y = length / 2;
  shape.moveTo(x - radius, y);
  shape.lineTo(-x + radius, y);
  shape.quadraticCurveTo(-x, y, -x, y - radius);
  shape.lineTo(-x, -y + radius);
  shape.quadraticCurveTo(-x, -y, -x + radius, -y);
  shape.lineTo(x - radius, -y);
  shape.quadraticCurveTo(x, -y, x, -y + radius);
  shape.lineTo(x, y - radius);
  shape.quadraticCurveTo(x, y, x - radius, y);
  return new THREE.ExtrudeGeometry(shape, {
    depth: thickness, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2, curveSegments: 5
  });
}

// Bend the padded highback around the heel and leave a cutout through its spine.
function highbackGeometry() {
  const outline = new THREE.Shape();
  outline.moveTo(-6.1, 0);
  outline.lineTo(-5.2, 12);
  outline.bezierCurveTo(-5.2, 18, -8.5, 22, 0, 22);
  outline.bezierCurveTo(8.5, 22, 5.2, 18, 5.2, 12);
  outline.lineTo(6.1, 0);
  const slot = new THREE.Path();
  slot.moveTo(-3.5, 16);
  slot.quadraticCurveTo(0, 19, 3.5, 16);
  slot.lineTo(1.3, 9);
  slot.quadraticCurveTo(0, 7, -1.3, 9);
  outline.holes.push(slot);
  const shell = new THREE.ExtrudeGeometry(outline, {
    depth: 0.8, bevelSize: 0.23, bevelThickness: 0.22, bevelSegments: 3
  });
  const points = shell.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i);
    const height = points.getY(i);
    points.setZ(i, points.getZ(i) - x * x * 0.078 - height * 0.14);
  }
  shell.computeVertexNormals();
  shell.rotateX(Math.PI / 2);
  return shell;
}

function strap(binding, y, height, width, angle) {
  const arch = new THREE.Shape();
  arch.moveTo(-6.2, 0);
  arch.bezierCurveTo(-6.5, height * 0.87, -4, height, 0, height);
  arch.bezierCurveTo(4, height, 6.5, height * 0.87, 6.2, 0);
  arch.lineTo(5.3, 0);
  arch.bezierCurveTo(5.4, height * 0.7, 3.4, height - 1.2, 0, height - 1.2);
  arch.bezierCurveTo(-3.4, height - 1.2, -5.4, height * 0.7, -5.3, 0);
  const geometry = new THREE.ExtrudeGeometry(arch, {
    depth: width, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 2
  });
  geometry.translate(0, 0, -width / 2);
  const band = mesh(binding, geometry, graphite, 0, y, 2.1);
  band.rotation.x = Math.PI / 2 - angle;
  mesh(band, new THREE.BoxGeometry(6.3, 0.4, width * 0.65), rubber, 0, height, 0);
  mesh(band, new THREE.BoxGeometry(3.1, 1.1, width * 0.76), buckle, -3.7, height - 0.1, 0).rotation.z = 0.45;
  mesh(band, new THREE.BoxGeometry(2.2, 0.5, width * 0.52), steel, -3.65, height + 0.48, 0).rotation.z = 0.45;
}

function binding() {
  const group = new THREE.Group();
  mesh(group, roundedPlate(12.3, 26, 3.5, 1.35), graphite, 0, 0, 0.2);
  for (const end of [-1, 1]) {
    mesh(group, roundedPlate(11.1, 7.8, 2.1, 0.6), rubber, 0, end * 8.35, 1.6);
    for (let i = 0; i < 4; i++) {
      mesh(group, new THREE.BoxGeometry(8.8, 0.22, 0.2), graphite, 0, end * (6.1 + i * 1.5), 2.25);
    }
    const rail = new THREE.Shape();
    rail.moveTo(-12, 0);
    rail.lineTo(-12, 6);
    rail.quadraticCurveTo(-10, 10, -6, 6);
    rail.lineTo(0, 3.3);
    rail.lineTo(10, 2.2);
    rail.lineTo(10, 0);
    const wall = new THREE.ExtrudeGeometry(rail, {
      depth: 0.75, bevelThickness: 0.2, bevelSize: 0.24, bevelSegments: 2
    });
    wall.rotateX(Math.PI / 2);
    wall.rotateZ(Math.PI / 2);
    mesh(group, wall, graphite, end * 5.8 - 0.38, 0, 1);
    const pivot = new THREE.CylinderGeometry(1.06, 1.06, 0.38, 20);
    mesh(group, pivot, steel, end * 6.4, -9, 6.6).rotation.z = Math.PI / 2;
  }
  const disc = new THREE.CylinderGeometry(4.65, 4.65, 0.54, 40);
  mesh(group, disc, buckle, 0, 0, 1.8).rotation.x = Math.PI / 2;
  for (const x of [-2, 2]) {
    for (const y of [-2, 2]) {
      const screw = new THREE.CylinderGeometry(0.55, 0.55, 0.4, 14);
      mesh(group, screw, steel, x, y, 2.15).rotation.x = Math.PI / 2;
    }
  }
  mesh(group, highbackGeometry(), graphite, 0, -12, 3);
  mesh(group, roundedPlate(6.4, 1.05, 0.42, 0.1), orange, 0, -8.87, 22.4).rotation.x = -1.7;
  strap(group, 8.6, 6.8, 3.7, 0);
  strap(group, -4.3, 11.4, 5.1, 0.24);
  return group;
}

export async function createBoard(canvas, gl) {
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1.3, 100, 500);
  camera.position.z = 277;
  const board = new THREE.Group();
  scene.add(board);

  const loader = new THREE.TextureLoader();
  const [deck, base] = await Promise.all(['deck', 'base'].map(async side => {
    const texture = await loader.loadAsync('assets/img/snowboard/' + side + '.webp');
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.64 });
  }));
  deck.color.setHex(0xe2e7ed);
  const sidewall = graphite.clone();
  const edge = steel.clone();
  sidewall.side = edge.side = THREE.DoubleSide;
  mesh(board, deckGeometry(), [deck, base, sidewall, edge]);
  const front = binding();
  const rear = front.clone();
  for (const foot of [front, rear]) {
    const sign = foot === front ? 1 : -1;
    foot.position.set(0, sign * 27.5, profile(27.5).height);
    foot.rotation.z = -Math.PI / 2 + sign * 0.25;
    board.add(foot);
  }

  const key = new THREE.DirectionalLight(0xfffaf5, 2.2);
  key.position.set(-65, 95, 150);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -70, right: 70, bottom: -70, top: 70, near: 50, far: 310 });
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.14;
  key.shadow.bias = -0.0003;
  const rim = new THREE.DirectionalLight(0xc8dcff, 2.6);
  rim.position.set(1, 2, -1);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0xbebfca, 1.7));

  return function draw(roll, pitch) {
    // Supersample fine lines on small screens and cap the GPU buffer on wide ones.
    const width = Math.min(1500, Math.round(canvas.clientWidth * Math.max(2, devicePixelRatio)));
    if (!width) return;
    if (canvas.width !== width) renderer.setSize(width, Math.round(width / camera.aspect), false);
    board.rotation.set(pitch - 0.18, roll - 0.68, -0.91, 'ZXY');
    renderer.render(scene, camera);
  };
}
