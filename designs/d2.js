import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

function makePcbTexture(label, accentHex) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle substrate grid
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
  }

  // Orthogonal PCB copper traces
  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.36;
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const startX = 120 + (i % 6) * 140;
    const startY = 120 + Math.floor(i / 6) * 200;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + 75, startY);
    ctx.lineTo(startX + 105, startY + 30);
    ctx.lineTo(startX + 105, startY + 120);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(startX, startY, 5, 0, Math.PI * 2);
    ctx.fillStyle = accentHex;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Silkscreen border & label
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 976, 976);

  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '600 28px monospace';
  ctx.fillText(label, 52, 74);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

function makeChipTexture(title, sub, color) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f1420';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 476, 476);

  // Pin ticks around edge
  ctx.fillStyle = color;
  for (let i = 56; i <= 456; i += 36) {
    ctx.fillRect(i, 4, 14, 14);
    ctx.fillRect(i, 494, 14, 14);
    ctx.fillRect(4, i, 14, 14);
    ctx.fillRect(494, i, 14, 14);
  }

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 44px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 238);

  ctx.fillStyle = color;
  ctx.font = '500 26px monospace';
  ctx.fillText(sub, 256, 294);

  return new THREE.CanvasTexture(c);
}

(function initPcbScene() {
  const canvas = document.getElementById('pcb-canvas');
  if (!canvas) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (e) {
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(5.4, 4.9, 6.4);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
  dirLight.position.set(5, 8, 5);
  scene.add(dirLight);
  const emeraldLight = new THREE.PointLight(0x10b981, 4, 14);
  emeraldLight.position.set(0, 2.2, 0);
  scene.add(emeraldLight);

  const rig = new THREE.Group();
  scene.add(rig);

  // 3 Stacked PCB Planes
  const layers = [
    { name: 'LAYER_03 // AI_CLIENTS_BUS', y: 0.9, color: '#3b82f6', opacity: 0.48 },
    { name: 'LAYER_02 // MCP_HOST_KERNEL', y: 0.0, color: '#10b981', opacity: 0.85 },
    { name: 'LAYER_01 // LOCAL_SOCKETS_PG_REDIS', y: -0.9, color: '#f59e0b', opacity: 0.65 }
  ];

  const layerGroups = layers.map((l) => {
    const g = new THREE.Group();
    g.position.y = l.y;
    g.userData.baseY = l.y;

    const boardGeo = new THREE.BoxGeometry(5.2, 0.06, 4.4);
    const boardMat = new THREE.MeshStandardMaterial({
      map: makePcbTexture(l.name, l.color),
      transparent: true,
      opacity: l.opacity,
      roughness: 0.35,
      metalness: 0.45
    });
    const board = new THREE.Mesh(boardGeo, boardMat);
    g.add(board);

    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(boardGeo),
      new THREE.LineBasicMaterial({ color: l.color, transparent: true, opacity: 0.55 })
    );
    g.add(edge);
    rig.add(g);
    return g;
  });

  // Top layer: 3 Silicon Model Dies (Claude, GPT, Gemini)
  const modelSpecs = [
    { x: -1.55, z: -0.7, title: 'CLAUDE', sub: '3.7 SONNET', color: '#f59e0b' },
    { x: 0.0, z: -0.95, title: 'GPT', sub: 'o3-MINI', color: '#10b981' },
    { x: 1.55, z: -0.7, title: 'GEMINI', sub: '2.0 FLASH', color: '#3b82f6' }
  ];
  modelSpecs.forEach((m) => {
    const dieGeo = new THREE.BoxGeometry(1.15, 0.22, 1.15);
    const dieMat = new THREE.MeshStandardMaterial({
      map: makeChipTexture(m.title, m.sub, m.color),
      roughness: 0.25,
      metalness: 0.6
    });
    const die = new THREE.Mesh(dieGeo, dieMat);
    die.position.set(m.x, 0.14, m.z);
    layerGroups[0].add(die);
  });

  // Middle layer: Central MCP Host Processor + AES-GCM-256 Enclave
  const coreGeo = new THREE.BoxGeometry(1.65, 0.34, 1.45);
  const coreMesh = new THREE.Mesh(
    coreGeo,
    new THREE.MeshStandardMaterial({
      map: makeChipTexture('MCP HOST', '14ms SYNC', '#10b981'),
      roughness: 0.2,
      metalness: 0.72
    })
  );
  coreMesh.position.set(0, 0.2, 0.2);
  layerGroups[1].add(coreMesh);

  const aesMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.24, 0.9),
    new THREE.MeshStandardMaterial({
      map: makeChipTexture('AES-256', 'EPHEMERAL', '#6ee7b7'),
      roughness: 0.25,
      metalness: 0.65
    })
  );
  aesMesh.position.set(1.7, 0.15, 0.8);
  layerGroups[1].add(aesMesh);

  // Bottom layer: Local Sockets (PG 5432, Redis 6379, Git Event Log)
  const dbSpecs = [
    { x: -1.45, z: 0.75, title: 'PG:5432', sub: '3ms SOCKET', color: '#f59e0b' },
    { x: 0.0, z: 0.85, title: 'REDIS', sub: '1.2ms :6379', color: '#ef4444' },
    { x: 1.45, z: 0.75, title: 'GIT LOG', sub: '#9fa2c4', color: '#3b82f6' }
  ];
  dbSpecs.forEach((d) => {
    const db = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.24, 1.0),
      new THREE.MeshStandardMaterial({
        map: makeChipTexture(d.title, d.sub, d.color),
        roughness: 0.3,
        metalness: 0.55
      })
    );
    db.position.set(d.x, 0.15, d.z);
    layerGroups[2].add(db);
  });

  // Orthogonal Vertical Via Bus Traces + Instanced Signal Pulses
  const tracePaths = [
    new THREE.CatmullRomCurve3([new THREE.Vector3(-1.55, 0.95, -0.7), new THREE.Vector3(-1.55, 0.35, -0.2), new THREE.Vector3(-0.3, 0.1, 0.2)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.95, -0.95), new THREE.Vector3(0, 0.45, -0.4), new THREE.Vector3(0, 0.1, 0.2)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(1.55, 0.95, -0.7), new THREE.Vector3(1.55, 0.35, -0.2), new THREE.Vector3(0.3, 0.1, 0.2)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.0, 0.2), new THREE.Vector3(-1.45, -0.4, 0.75), new THREE.Vector3(-1.45, -0.85, 0.75)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.0, 0.2), new THREE.Vector3(0, -0.45, 0.85), new THREE.Vector3(0, -0.85, 0.85)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.0, 0.2), new THREE.Vector3(1.45, -0.4, 0.75), new THREE.Vector3(1.45, -0.85, 0.75)])
  ];
  const traceColors = [0xf59e0b, 0x10b981, 0x3b82f6, 0xf59e0b, 0xef4444, 0x3b82f6];

  tracePaths.forEach((curve, i) => {
    rig.add(new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.022, 6, false),
      new THREE.MeshBasicMaterial({ color: traceColors[i], transparent: true, opacity: 0.55 })
    ));
  });

  const pulsesPerTrace = 8;
  const pulseInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.11, 0.11, 0.11),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    tracePaths.length * pulsesPerTrace
  );
  const pulseState = [];
  const col = new THREE.Color();
  for (let t = 0; t < tracePaths.length; t++) {
    col.setHex(traceColors[t]);
    for (let k = 0; k < pulsesPerTrace; k++) {
      const idx = t * pulsesPerTrace + k;
      pulseInst.setColorAt(idx, col);
      pulseState.push({ trace: t, u: k / pulsesPerTrace });
    }
  }
  pulseInst.instanceColor.needsUpdate = true;
  rig.add(pulseInst);

  let mode = 'dispatch';
  let explodeFactor = 1.0;
  let speedMul = 1.0;
  const readout = document.getElementById('pcb-readout');

  document.querySelectorAll('[data-pcb-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.getAttribute('data-pcb-mode');
      document.querySelectorAll('[data-pcb-mode]').forEach((b) => b.classList.toggle('is-active', b === btn));
      if (mode === 'dispatch') { explodeFactor = 1.0; speedMul = 1.0; if (readout) readout.textContent = 'STREAM: 3 MODELS CONCURRENT · 14ms'; }
      if (mode === 'sync') { explodeFactor = 1.05; speedMul = 2.6; if (readout) readout.textContent = 'SYNC BURST: CHECKSUM 9fa2c4 -> ALL NODES'; }
      if (mode === 'seal') { explodeFactor = 0.85; speedMul = 0.65; if (readout) readout.textContent = 'ENCLAVE: AES-GCM-256 KEY SEALED'; }
      if (mode === 'explode') { explodeFactor = 1.65; speedMul = 1.2; if (readout) readout.textContent = 'STACK: 3 HARDWARE LAYERS EXPANDED'; }
    });
  });

  let targetRotY = -0.35;
  let targetRotX = 0.05;
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    targetRotY = -0.35 + nx * 0.55;
    targetRotX = 0.05 + ny * 0.28;
  });

  function resize() {
    const w = canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || 430;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  const dummy = new THREE.Object3D();
  const pt = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();

    rig.rotation.y += (targetRotY + Math.sin(t * 0.35) * 0.08 - rig.rotation.y) * 0.06;
    rig.rotation.x += (targetRotX - rig.rotation.x) * 0.06;

    layerGroups.forEach((g) => {
      const targetY = g.userData.baseY * explodeFactor;
      g.position.y += (targetY - g.position.y) * 0.08;
    });

    for (let i = 0; i < pulseState.length; i++) {
      const p = pulseState[i];
      p.u = (p.u + dt * 0.35 * speedMul) % 1;
      tracePaths[p.trace].getPointAt(p.u, pt);
      pt.y *= explodeFactor;
      dummy.position.copy(pt);
      dummy.rotation.set(t * 2, t * 2, 0);
      dummy.updateMatrix();
      pulseInst.setMatrixAt(i, dummy.matrix);
    }
    pulseInst.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }
  animate();
})();

/* ⌘K Command Palette */
const cmdModal = document.getElementById('cmdk-modal');
const cmdOut = document.getElementById('cmdk-out');
function toggleCmdk(force) {
  if (!cmdModal) return;
  const open = typeof force === 'boolean' ? force : !cmdModal.classList.contains('is-open');
  cmdModal.classList.toggle('is-open', open);
}
window.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    toggleCmdk();
  } else if (e.key === 'Escape') {
    toggleCmdk(false);
  }
});
document.querySelectorAll('[data-open-cmdk]').forEach((b) => b.addEventListener('click', () => toggleCmdk(true)));
cmdModal?.addEventListener('click', (e) => { if (e.target === cmdModal) toggleCmdk(false); });

document.querySelectorAll('[data-cmd]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const cmd = btn.getAttribute('data-cmd');
    if (cmd === 'start') {
      cmdOut.textContent = '$ indchat mcp start --port 8080\n[ok] MCP host listening on loopback :8080\n[ok] 13 connectors mounted (pg:3ms, redis:1.2ms)\n[ok] Checksum 9fa2c4 broadcast in 14ms';
    } else if (cmd === 'diff') {
      cmdOut.textContent = '$ indchat diff #1041\nauthor: gemini-2.0-flash | git#9fa2c4\n+ const sealed = aesGcm256.seal(token, key);\n- process.env.RAW_TOKEN_CACHE = token;';
    } else if (cmd === 'copy') {
      const json = '{\n  "mcpServers": {\n    "indchat": { "url": "https://your-workspace.indchat.com/mcp" }\n  }\n}';
      navigator.clipboard?.writeText(json);
      cmdOut.textContent = 'Copied mcpServers config to clipboard.';
    } else if (cmd.startsWith('#')) {
      toggleCmdk(false);
      document.querySelector(cmd)?.scrollIntoView({ behavior: 'smooth' });
    }
  });
});
