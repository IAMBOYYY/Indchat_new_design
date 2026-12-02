import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const LAYERS = [
  {
    name: '04 · AI Clients Layer',
    spec: 'Claude 3.7 Sonnet (45ms), GPT o3-mini (52ms), Gemini 2.0 Flash (14ms sync). Curved holographic endpoints reading identical project context.',
    code: 'streams: 3 concurrent · token_queues: balanced',
    camY: 2.35,
    baseY: 2.05
  },
  {
    name: '03 · MCP Router & Balancer',
    spec: 'Model Context Protocol host on loopback :8080. Balances rate limits, broadcasts 14ms checksums (9fa2c4), and seals keys under AES-GCM-256.',
    code: 'indchat mcp start --port 8080 // AES-GCM-256',
    camY: 0.95,
    baseY: 0.72
  },
  {
    name: '02 · Append-Only Git Event Store',
    spec: 'Every prompt, tool call and file patch is recorded with timestamp, model ID, and git hash. Snapshot #1041 writes before disk mutation.',
    code: 'snapshot #1041 -> 1-click diff & rollback',
    camY: -0.45,
    baseY: -0.62
  },
  {
    name: '01 · Local Sockets & 13 Connectors',
    spec: 'PostgreSQL (:5432, 3ms), Redis (:6379, 1.2ms), Prisma ORM (5ms), plus GitHub, Figma, Slack, Linear, Notion, Drive, Calendar & Perplexity.',
    code: 'pg://localhost:5432 (3ms) · redis://:6379 (1.2ms)',
    camY: -1.75,
    baseY: -1.95
  }
];

function makeScreenTex(label, color) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#091124';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 240);
  ctx.fillStyle = color;
  ctx.font = '700 30px monospace';
  ctx.fillText(label, 28, 56);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 20px monospace';
  ctx.fillText('MCP://SYNC 14ms  CHK#9fa2c4', 28, 112);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('> reading shared schema.prisma', 28, 160);
  ctx.fillText('> writing signed diff #1041', 28, 200);
  return new THREE.CanvasTexture(c);
}

(function initExplodedStack() {
  const canvas = document.getElementById('stack-canvas');
  if (!canvas) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (e) {
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(5.4, 2.2, 7.6);

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const l1 = new THREE.PointLight(0x06b6d4, 6, 20); l1.position.set(-4, 4, 4); scene.add(l1);
  const l2 = new THREE.PointLight(0x8b5cf6, 6, 20); l2.position.set(4, -2, 4); scene.add(l2);

  const root = new THREE.Group();
  scene.add(root);

  const layerGroups = [new THREE.Group(), new THREE.Group(), new THREE.Group(), new THREE.Group()];
  layerGroups.forEach((g, idx) => {
    g.position.y = LAYERS[idx].baseY;
    g.userData.layerIdx = idx;
    root.add(g);
  });

  // Layer 4 (idx 0): 3 Curved Holographic AI Client Screens
  const screenSpecs = [
    { angle: -0.95, label: 'CLAUDE 3.7', color: '#f59e0b' },
    { angle: 0.0, label: 'GPT o3-MINI', color: '#10b981' },
    { angle: 0.95, label: 'GEMINI 2.0', color: '#06b6d4' }
  ];
  screenSpecs.forEach((s) => {
    const geo = new THREE.CylinderGeometry(2.1, 2.1, 0.9, 24, 1, true, s.angle - 0.36, 0.72);
    const mat = new THREE.MeshBasicMaterial({
      map: makeScreenTex(s.label, s.color),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92
    });
    const m = new THREE.Mesh(geo, mat);
    m.userData.layerIdx = 0;
    layerGroups[0].add(m);
  });

  // Layer 3 (idx 1): MCP Router Waveguide TorusKnot + Containment Glass Ring
  const knotGeo = new THREE.TorusKnotGeometry(0.82, 0.18, 96, 16, 2, 3);
  const knotMat = new THREE.MeshStandardMaterial({
    color: 0x4f46e5,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.38,
    roughness: 0.22,
    metalness: 0.78
  });
  const knot = new THREE.Mesh(knotGeo, knotMat);
  knot.rotation.x = Math.PI / 2;
  knot.scale.set(1, 1, 0.45);
  knot.userData.layerIdx = 1;
  layerGroups[1].add(knot);

  const ringFrame = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.3, 0.1, 6, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x06b6d4, wireframe: true, transparent: true, opacity: 0.45 })
  );
  ringFrame.userData.layerIdx = 1;
  layerGroups[1].add(ringFrame);

  // Layer 2 (idx 2): Helical Git Event Store Ribbon & Snapshot Rungs
  const helixPts = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 3.5;
    helixPts.push(new THREE.Vector3(Math.cos(a) * 1.55, (i / 48 - 0.5) * 0.6, Math.sin(a) * 1.55));
  }
  const helixCurve = new THREE.CatmullRomCurve3(helixPts);
  const helixTube = new THREE.Mesh(
    new THREE.TubeGeometry(helixCurve, 72, 0.045, 8, false),
    new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x4f46e5, emissiveIntensity: 0.45 })
  );
  helixTube.userData.layerIdx = 2;
  layerGroups[2].add(helixTube);

  for (let r = 0; r < 6; r++) {
    const t = r / 5;
    const p = helixCurve.getPointAt(t);
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x06b6d4, emissiveIntensity: 0.5 })
    );
    bar.position.copy(p);
    bar.userData.layerIdx = 2;
    layerGroups[2].add(bar);
  }

  // Layer 1 (idx 3): 13 Connector Pillar Matrix on Base Plate
  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.08, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 })
  );
  basePlate.userData.layerIdx = 3;
  layerGroups[3].add(basePlate);

  const pillarColors = [0x06b6d4, 0x10b981, 0xf59e0b, 0x818cf8];
  for (let i = 0; i < 13; i++) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const h = 0.32 + ((i * 7) % 5) * 0.12;
    const p = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, h, 0.42),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: pillarColors[i % pillarColors.length],
        emissiveIntensity: 0.45,
        roughness: 0.25
      })
    );
    p.position.set(-1.5 + col * 0.75, h / 2 + 0.05, -0.9 + row * 0.9);
    p.userData.layerIdx = 3;
    layerGroups[3].add(p);
  }

  let exploded = true;
  let activeLayer = 1;

  function updateUI(idx) {
    activeLayer = idx;
    const info = LAYERS[idx];
    document.getElementById('layer-title').textContent = info.name;
    document.getElementById('layer-spec').textContent = info.spec;
    document.getElementById('layer-code').textContent = info.code;
    document.querySelectorAll('.layer-btn').forEach((b, i) => b.classList.toggle('is-active', i === idx));
  }

  document.querySelectorAll('.layer-btn').forEach((btn, idx) => {
    btn.addEventListener('click', () => updateUI(idx));
  });

  const btnExplode = document.getElementById('btn-explode');
  const btnAssemble = document.getElementById('btn-assemble');
  btnExplode?.addEventListener('click', () => {
    exploded = true;
    btnExplode.classList.add('is-active');
    btnAssemble.classList.remove('is-active');
  });
  btnAssemble?.addEventListener('click', () => {
    exploded = false;
    btnAssemble.classList.add('is-active');
    btnExplode.classList.remove('is-active');
  });

  let dragging = false, px = 0, py = 0, rotY = -0.35, rotX = 0.08;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; px = e.clientX; py = e.clientY; });
  window.addEventListener('pointerup', () => { dragging = false; });
  window.addEventListener('pointermove', (e) => {
    if (dragging) {
      rotY += (e.clientX - px) * 0.007;
      rotX = Math.max(-0.5, Math.min(0.55, rotX + (e.clientY - py) * 0.005));
      px = e.clientX; py = e.clientY;
    }
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(root.children, true);
    if (hits.length > 0 && typeof hits[0].object.userData.layerIdx === 'number') {
      updateUI(hits[0].object.userData.layerIdx);
    }
  });

  function resize() {
    const w = canvas.parentElement.clientWidth;
    const h = canvas.parentElement.clientHeight || 490;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  const lookTarget = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    root.rotation.y += (rotY + t * 0.1 - root.rotation.y) * 0.05;
    root.rotation.x += (rotX - root.rotation.x) * 0.06;

    const factor = exploded ? 1.0 : 0.44;
    layerGroups.forEach((g, idx) => {
      const targetY = LAYERS[idx].baseY * factor;
      g.position.y += (targetY - g.position.y) * 0.08;
    });

    knot.rotation.z = t * 0.45;
    layerGroups[2].rotation.y = -t * 0.18;

    const targetCamY = LAYERS[activeLayer].camY * factor * 0.6 + 0.5;
    camera.position.y += (targetCamY - camera.position.y) * 0.05;
    lookTarget.set(0, LAYERS[activeLayer].baseY * factor * 0.45, 0);
    camera.lookAt(lookTarget);

    renderer.render(scene, camera);
  }
  animate();
  updateUI(1);
})();

/* Interactive MCP Config Builder */
const cfgOut = document.getElementById('cfg-output');
function rebuildConfig() {
  const checked = Array.from(document.querySelectorAll('[data-cfg-opt]:checked')).map((el) => el.value);
  const config = {
    command: 'indchat mcp start --port 8080',
    mcpServers: {
      indchat: {
        url: 'https://your-workspace.indchat.com/mcp',
        clients: checked.filter((v) => ['claude-3.7', 'chatgpt-o3', 'gemini-2.0', 'cursor'].includes(v)),
        connectors: checked.filter((v) => ['postgres:5432', 'redis:6379', 'github', 'linear'].includes(v)),
        encryption: 'AES-GCM-256',
        syncLatencyMs: 14
      }
    }
  };
  if (cfgOut) cfgOut.textContent = JSON.stringify(config, null, 2);
}
document.querySelectorAll('[data-cfg-opt]').forEach((el) => el.addEventListener('change', rebuildConfig));
rebuildConfig();
