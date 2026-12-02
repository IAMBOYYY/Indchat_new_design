import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

function makePlateTexture(title, lines, accent) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 800;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#faf8f3';
  ctx.fillRect(0, 0, 640, 800);

  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, 608, 768);

  // Header stripe
  ctx.fillStyle = accent;
  ctx.fillRect(16, 16, 608, 72);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px monospace';
  ctx.fillText(title, 40, 62);

  // Ruled lines + manuscript code
  ctx.strokeStyle = 'rgba(17,17,17,0.12)';
  ctx.lineWidth = 2;
  for (let y = 140; y < 740; y += 44) {
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(600, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#111111';
  ctx.font = '500 22px monospace';
  lines.forEach((line, i) => {
    ctx.fillText(line, 44, 174 + i * 44);
  });

  ctx.fillStyle = '#57534e';
  ctx.font = '500 18px monospace';
  ctx.fillText('MCP SHARED RECORD · CHECKSUM 9fa2c4', 44, 750);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

(function initTopoPlates() {
  const canvas = document.getElementById('topo-canvas');
  if (!canvas) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (e) {
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 2.2, 7.6);
  camera.lookAt(0, 0.25, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 0.9);
  key.position.set(4, 7, 5);
  scene.add(key);

  // Parametric Topographic Surface
  const seg = 64;
  const planeGeo = new THREE.PlaneGeometry(11, 8, seg, seg);
  planeGeo.rotateX(-Math.PI / 2);
  const posAttr = planeGeo.attributes.position;
  const baseXZ = [];
  for (let i = 0; i < posAttr.count; i++) {
    baseXZ.push([posAttr.getX(i), posAttr.getZ(i)]);
  }

  const solidMesh = new THREE.Mesh(
    planeGeo,
    new THREE.MeshStandardMaterial({
      color: 0xe6e0d4,
      roughness: 0.92,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: 1
    })
  );
  solidMesh.position.y = -1.55;
  scene.add(solidMesh);

  const wireMesh = new THREE.Mesh(
    planeGeo,
    new THREE.MeshBasicMaterial({ color: 0xff4b1f, wireframe: true, transparent: true, opacity: 0.24 })
  );
  wireMesh.position.y = -1.54;
  scene.add(wireMesh);

  // 3 Interactive 3D Context Plates
  const plateConfigs = [
    {
      title: '01 / BRIEF.md',
      accent: '#111111',
      lines: [
        '# IndChat Shared Context',
        'models: claude-3.7, o3-mini,',
        '        gemini-2.0-flash',
        'sync_interval: 14ms',
        'telemetry: disabled',
        'encryption: AES-GCM-256',
        'loopback_pg: localhost:5432',
        'loopback_redis: localhost:6379'
      ]
    },
    {
      title: '02 / SCHEMA.sql',
      accent: '#ff4b1f',
      lines: [
        'CREATE TABLE waitlist (',
        '  id uuid PRIMARY KEY,',
        '  email text UNIQUE NOT NULL,',
        '  token uuid NOT NULL,',
        '  confirmed boolean DEFAULT false,',
        '  created_at timestamptz',
        ');',
        '-- introspected in 3.0ms'
      ]
    },
    {
      title: '03 / DIFF #1041',
      accent: '#0f766e',
      lines: [
        'author: Gemini 2.0 Flash',
        'git_hash: 9fa2c4',
        '+ sealed = aesGcm256(token)',
        '+ await mailer.dispatch(email)',
        '- env.RAW_TOKEN = token',
        'snapshot_before: #1040',
        'status: APPROVED BY HUMAN',
        'rollback: 1-click ready'
      ]
    }
  ];

  const platesGroup = new THREE.Group();
  scene.add(platesGroup);

  const plateMeshes = plateConfigs.map((cfg, idx) => {
    const geo = new THREE.BoxGeometry(2.15, 2.75, 0.08);
    const frontMat = new THREE.MeshStandardMaterial({ map: makePlateTexture(cfg.title, cfg.lines, cfg.accent), roughness: 0.4 });
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 });
    const mesh = new THREE.Mesh(geo, [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat]);
    mesh.userData.idx = idx;
    platesGroup.add(mesh);
    return mesh;
  });

  let activePlate = 0;
  const caption = document.getElementById('plate-caption');
  const plateNotes = [
    'BRIEF.md — every model reads identical constraints.',
    'SCHEMA.sql — live 3ms Postgres introspection shared over MCP.',
    'DIFF #1041 — signed authorship & one-click rollback.'
  ];

  function selectPlate(idx) {
    activePlate = idx;
    document.querySelectorAll('.plate-tab').forEach((b, i) => b.classList.toggle('is-active', i === idx));
    if (caption) caption.textContent = plateNotes[idx];
  }
  document.querySelectorAll('.plate-tab').forEach((btn, i) => {
    btn.addEventListener('click', () => selectPlate(i));
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let mouseX = 0;
  let mouseY = 0;

  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouseY = -((e.clientY - r.top) / r.height) * 2 + 1;
  });

  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(plateMeshes, false);
    if (hits.length > 0) selectPlate(hits[0].object.userData.idx);
  });

  function resize() {
    const w = canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    for (let i = 0; i < posAttr.count; i++) {
      const x = baseXZ[i][0];
      const z = baseXZ[i][1];
      const dist = Math.hypot(x - mouseX * 3.5, z + mouseY * 2.5);
      const ripple = Math.sin(dist * 2.1 - t * 2.4) * Math.exp(-dist * 0.35) * 0.28;
      const ridge = Math.sin(x * 0.65 + t * 0.4) * Math.cos(z * 0.7 - t * 0.3) * 0.42;
      posAttr.setY(i, ridge + ripple);
    }
    posAttr.needsUpdate = true;
    planeGeo.computeVertexNormals();

    plateMeshes.forEach((mesh, i) => {
      const offset = (i - activePlate + 3) % 3;
      const targetPos = offset === 0
        ? new THREE.Vector3(0, 0.45 + Math.sin(t * 1.4) * 0.06, 1.55)
        : offset === 1
          ? new THREE.Vector3(1.85, 0.35 + Math.cos(t * 1.2) * 0.05, -0.45)
          : new THREE.Vector3(-1.85, 0.35 + Math.sin(t * 1.1) * 0.05, -0.45);
      const targetRotY = offset === 0 ? mouseX * 0.22 : offset === 1 ? -0.45 : 0.45;
      mesh.position.lerp(targetPos, 0.08);
      mesh.rotation.y += (targetRotY - mesh.rotation.y) * 0.08;
      mesh.rotation.x += (mouseY * 0.08 - mesh.rotation.x) * 0.08;
    });

    renderer.render(scene, camera);
  }
  animate();
  selectPlate(0);
})();

/* Tactile 3D Perspective Diff Deck Controls */
const deckCards = Array.from(document.querySelectorAll('.deck-card'));
const deckStatus = document.getElementById('deck-status');
let topIdx = 0;

function layoutDeck() {
  deckCards.forEach((card, i) => {
    const pos = (i - topIdx + deckCards.length) % deckCards.length;
    card.setAttribute('data-pos', String(pos));
  });
}
document.getElementById('deck-next')?.addEventListener('click', () => {
  topIdx = (topIdx + 1) % deckCards.length;
  layoutDeck();
  if (deckStatus) deckStatus.textContent = 'Inspecting proposal ' + (topIdx + 1) + ' of 3.';
});
document.getElementById('deck-approve')?.addEventListener('click', () => {
  if (deckStatus) deckStatus.textContent = 'Approved proposal ' + (topIdx + 1) + ' · stamped to append-only timeline (#1041).';
});
document.getElementById('deck-revert')?.addEventListener('click', () => {
  topIdx = 0;
  layoutDeck();
  if (deckStatus) deckStatus.textContent = 'Reverted cleanly to pre-run snapshot #1040.';
});
