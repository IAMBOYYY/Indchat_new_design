import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

/* 1. Hero Full-Bleed GLSL Vercel Mesh-Gradient & Contour Shader */
(function initHeroShader() {
  const canvas = document.getElementById('hero-shader');
  if (!canvas) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    return;
  }
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    u_time: { value: 0 },
    u_res: { value: new THREE.Vector2(canvas.clientWidth, canvas.clientHeight) },
    u_mouse: { value: new THREE.Vector2(0.5, 0.5) }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform float u_time;
      uniform vec2 u_res;
      uniform vec2 u_mouse;

      vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
      vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

      float snoise(vec3 v) {
        const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
        const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
        vec3 i = floor(v + dot(v, C.yyy));
        vec3 x0 = v - i + dot(i, C.xxx);
        vec3 g = step(x0.yzx, x0.xyz);
        vec3 l = 1.0 - g;
        vec3 i1 = min(g.xyz, l.zxy);
        vec3 i2 = max(g.xyz, l.zxy);
        vec3 x1 = x0 - i1 + C.xxx;
        vec3 x2 = x0 - i2 + C.yyy;
        vec3 x3 = x0 - D.yyy;
        i = mod289(i);
        vec4 p = permute(permute(permute(
          i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
        float n_ = 0.142857142857;
        vec3 ns = n_ * D.wyz - D.xzx;
        vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
        vec4 x_ = floor(j * ns.z);
        vec4 y_ = floor(j - 7.0 * x_);
        vec4 x = x_ * ns.x + ns.yyyy;
        vec4 y = y_ * ns.x + ns.yyyy;
        vec4 h = 1.0 - abs(x) - abs(y);
        vec4 b0 = vec4(x.xy, y.xy);
        vec4 b1 = vec4(x.zw, y.zw);
        vec4 s0 = floor(b0) * 2.0 + 1.0;
        vec4 s1 = floor(b1) * 2.0 + 1.0;
        vec4 sh = -step(h, vec4(0.0));
        vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
        vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
        vec3 p0 = vec3(a0.xy, h.x);
        vec3 p1 = vec3(a0.zw, h.y);
        vec3 p2 = vec3(a1.xy, h.z);
        vec3 p3 = vec3(a1.zw, h.w);
        vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
        p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
        vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
        m = m * m;
        return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
      }

      void main() {
        vec2 uv = vUv;
        float aspect = u_res.x / max(u_res.y, 1.0);
        vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
        vec2 m = (u_mouse - 0.5) * 0.35;

        float t = u_time * 0.14;
        float n1 = snoise(vec3(p * 1.35 + m, t));
        float n2 = snoise(vec3(p * 2.1 - m * 0.7, t + 4.2));
        float n3 = snoise(vec3(p * 3.0 + vec2(n1, n2) * 0.4, t * 0.8));

        // Vercel DESIGN.md gradient stops
        vec3 cDevelopA = vec3(0.000, 0.486, 0.941); // #007cf0
        vec3 cDevelopB = vec3(0.000, 0.875, 0.847); // #00dfd8
        vec3 cPrevA    = vec3(0.475, 0.157, 0.792); // #7928ca
        vec3 cPrevB    = vec3(1.000, 0.000, 0.502); // #ff0080
        vec3 cShipA    = vec3(1.000, 0.302, 0.302); // #ff4d4d
        vec3 cShipB    = vec3(0.976, 0.796, 0.157); // #f9cb28

        float band1 = smoothstep(-0.6, 0.7, n1 + uv.x * 0.35);
        float band2 = smoothstep(-0.5, 0.75, n2 - uv.y * 0.25);
        float band3 = smoothstep(-0.4, 0.8, n3);

        vec3 col = mix(cDevelopA, cDevelopB, band1);
        col = mix(col, mix(cPrevA, cPrevB, band2), smoothstep(0.15, 0.85, uv.x + n1 * 0.3));
        col = mix(col, mix(cShipA, cShipB, band3), smoothstep(0.35, 1.0, (1.0 - uv.y) * 0.6 + n2 * 0.4));

        // Architectural 3D contour lines
        float wave = n1 * 0.55 + n2 * 0.35;
        float contour = abs(fract(wave * 7.5) - 0.5);
        float lineMask = 1.0 - smoothstep(0.0, 0.045, contour);
        col = mix(col, vec3(1.0), lineMask * 0.22);

        // Soft fade into white/canvas-soft near bottom & center readability halo
        float topMask = smoothstep(0.04, 0.92, uv.y);
        float halo = smoothstep(0.0, 0.55, length(p * vec2(0.85, 1.25)));
        float alpha = mix(0.12, 0.34, halo) * (0.28 + 0.72 * topMask);

        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  function resize() {
    const w = canvas.parentElement.clientWidth;
    const h = canvas.parentElement.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    uniforms.u_res.value.set(w, h);
  }
  resize();
  window.addEventListener('resize', resize);

  const targetMouse = new THREE.Vector2(0.5, 0.5);
  window.addEventListener('pointermove', (e) => {
    targetMouse.x = e.clientX / Math.max(window.innerWidth, 1);
    targetMouse.y = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
  });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    uniforms.u_time.value = clock.getElapsedTime();
    uniforms.u_mouse.value.lerp(targetMouse, 0.05);
    renderer.render(scene, camera);
  }
  animate();
})();

/* 2. Interactive 3D Spatial Git-DAG & MCP Packet Bus */
const COMMITS = [
  {
    id: '1039',
    hash: 'git#8c14a2',
    author: 'Claude 3.7 Sonnet',
    title: 'Define PostgreSQL waitlist schema & token constraint.',
    desc: 'Introspected localhost:5432 in 3ms over loopback MCP socket and added unique email index.',
    diff: [
      { t: 'ctx', s: '@@ -12,4 +12,9 @@ model WaitlistSeat {' },
      { t: 'add', s: '+  id        String   @id @default(uuid())' },
      { t: 'add', s: '+  email     String   @unique' },
      { t: 'add', s: '+  confirmed Boolean  @default(false)' },
      { t: 'ctx', s: '}' }
    ]
  },
  {
    id: '1040',
    hash: 'git#4e71b9',
    author: 'GPT o3-mini',
    title: 'Implement rate-limited POST /api/waitlist handler.',
    desc: 'Read schema from shared MCP timeline without re-prompting; wrote idempotent upsert and Redis window.',
    diff: [
      { t: 'ctx', s: '@@ -18,6 +18,7 @@ export async function POST(req) {' },
      { t: 'del', s: '-  if (hits.get(ip) > 5) return 429;' },
      { t: 'add', s: '+  const allowed = await redis.incrWindow(ip, 60);' },
      { t: 'add', s: '+  if (!allowed) return json({ error: "rate_limited" }, 429);' },
      { t: 'ctx', s: '   await db.waitlist.upsert({ email });' }
    ]
  },
  {
    id: '1041',
    hash: 'git#9fa2c4',
    author: 'Gemini 2.0 Flash',
    title: 'Sync confirmation mailer & AES-GCM-256 key drop.',
    desc: 'Checksum 9fa2c4 synced across all 3 active contexts in 14ms; transient worker drops key after dispatch.',
    diff: [
      { t: 'ctx', s: '@@ -31,5 +31,7 @@ await worker.withEphemeralKey(async (key) => {' },
      { t: 'add', s: '+  const sealed = aesGcm256.seal(token, key);' },
      { t: 'add', s: '+  await mailer.sendConfirm(email, sealed);' },
      { t: 'del', s: '-  process.env.RAW_TOKEN_CACHE = token;' },
      { t: 'ctx', s: '}); // key zeroed on exit' }
    ]
  },
  {
    id: '1042',
    hash: 'git#f208d1',
    author: 'Pending Review',
    title: 'Experimental batch confirm migration (awaiting approval).',
    desc: 'Proposed schema alteration flagged by diff guard. Click Approve to commit or Rollback to #1041.',
    diff: [
      { t: 'ctx', s: '@@ -14,2 +14,4 @@ model WaitlistSeat {' },
      { t: 'del', s: '-  confirmed Boolean @default(false)' },
      { t: 'add', s: '+  status    SeatStatus @default(QUEUED)' },
      { t: 'add', s: '+  priority  Int        @default(0)' }
    ]
  }
];

let selectedCommitIdx = 2;
let rollbackDirection = 1;

function renderInspector(idx, statusNote) {
  selectedCommitIdx = idx;
  const c = COMMITS[idx];
  document.getElementById('ins-hash').textContent = `${c.hash} · snapshot #${c.id}`;
  document.getElementById('ins-author').textContent = c.author;
  document.getElementById('ins-title').textContent = c.title;
  document.getElementById('ins-desc').textContent = statusNote || c.desc;
  const diffBox = document.getElementById('ins-diff');
  diffBox.innerHTML = c.diff.map((line) => {
    const cls = line.t === 'add' ? 'diff-line-add' : line.t === 'del' ? 'diff-line-del' : 'diff-line-ctx';
    return `<span class="${cls}">${line.s}</span>`;
  }).join('');
  document.querySelectorAll('.dag-pill').forEach((btn, i) => {
    btn.classList.toggle('is-active', i === idx);
  });
}

(function initDag3D() {
  const canvas = document.getElementById('dag-canvas');
  if (!canvas) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (e) {
    renderInspector(selectedCommitIdx);
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0.4, 2.2, 8.6);

  // Subtle architectural grid floor
  const grid = new THREE.GridHelper(18, 24, 0x2b2b32, 0x1a1a1f);
  grid.position.y = -1.65;
  scene.add(grid);

  const root = new THREE.Group();
  scene.add(root);

  // Lighting
  scene.add(new THREE.AmbientLight(0xffffff, 0.65));
  const pLight1 = new THREE.PointLight(0x00dfd8, 4.5, 16);
  pLight1.position.set(-4, 3, 4);
  scene.add(pLight1);
  const pLight2 = new THREE.PointLight(0xff0080, 4.0, 16);
  pLight2.position.set(4, -1, 4);
  scene.add(pLight2);

  // Three curved Catmull-Rom MCP stream rails (Claude, GPT, Gemini)
  const railConfigs = [
    { color: 0x00dfd8, y: 0.95, z: -0.7 },
    { color: 0x7928ca, y: 0.05, z: 0.55 },
    { color: 0xf9cb28, y: -0.85, z: -0.35 }
  ];

  const curves = [];
  railConfigs.forEach((cfg, idx) => {
    const pts = [
      new THREE.Vector3(-5.2, cfg.y * 1.45, cfg.z * 1.5),
      new THREE.Vector3(-2.6, cfg.y * 0.75, cfg.z * 0.9),
      new THREE.Vector3(0.0, cfg.y * 0.25, cfg.z * 0.4),
      new THREE.Vector3(2.6, cfg.y * 0.55, cfg.z * 0.8),
      new THREE.Vector3(5.2, cfg.y * 0.15, 0)
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    curves.push(curve);
    const tubeGeo = new THREE.TubeGeometry(curve, 72, 0.024, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.65 });
    root.add(new THREE.Mesh(tubeGeo, tubeMat));
  });

  // Central trunk rail (Append-only unified timeline)
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.2, 0, 0),
    new THREE.Vector3(-1.4, 0, 0),
    new THREE.Vector3(1.4, 0, 0),
    new THREE.Vector3(4.2, 0, 0)
  ]);
  root.add(new THREE.Mesh(
    new THREE.TubeGeometry(trunkCurve, 48, 0.04, 12, false),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })
  ));

  // Extruded bevelled 3D commit prism nodes along the timeline
  const hexShape = new THREE.Shape();
  const r = 0.44;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) hexShape.moveTo(x, y); else hexShape.lineTo(x, y);
  }
  hexShape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(hexShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2
  });
  extrudeGeo.center();

  const nodeMeshes = [];
  const nodeColors = [0x00dfd8, 0x7928ca, 0xf9cb28, 0xff0080];
  const nodePositions = [-3.1, -1.05, 1.05, 3.1];

  nodePositions.forEach((xPos, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x19191f,
      roughness: 0.28,
      metalness: 0.72,
      emissive: nodeColors[idx],
      emissiveIntensity: idx === selectedCommitIdx ? 0.55 : 0.14
    });
    const mesh = new THREE.Mesh(extrudeGeo, mat);
    mesh.position.set(xPos, 0, 0);
    mesh.userData = { commitIdx: idx };

    const edges = new THREE.EdgesGeometry(extrudeGeo);
    const line = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: nodeColors[idx], transparent: true, opacity: 0.9 })
    );
    mesh.add(line);

    // Connector bridge from stream rail to commit node
    const bridgeGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.15, 8);
    const bridge = new THREE.Mesh(bridgeGeo, new THREE.MeshBasicMaterial({ color: nodeColors[idx], transparent: true, opacity: 0.45 }));
    bridge.position.y = idx % 2 === 0 ? 0.55 : -0.55;
    mesh.add(bridge);

    root.add(mesh);
    nodeMeshes.push(mesh);
  });

  // Instanced MCP data packets streaming along the splines
  const PACKETS_PER_RAIL = 28;
  const totalPackets = PACKETS_PER_RAIL * curves.length;
  const packetGeo = new THREE.OctahedronGeometry(0.055, 0);
  const packetMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const packetInst = new THREE.InstancedMesh(packetGeo, packetMat, totalPackets);
  const packetData = [];
  const dummy = new THREE.Object3D();
  const cObj = new THREE.Color();

  for (let rIdx = 0; rIdx < curves.length; rIdx++) {
    cObj.setHex(railConfigs[rIdx].color);
    for (let p = 0; p < PACKETS_PER_RAIL; p++) {
      const id = rIdx * PACKETS_PER_RAIL + p;
      packetInst.setColorAt(id, cObj);
      packetData.push({
        curveIdx: rIdx,
        t: p / PACKETS_PER_RAIL,
        speed: 0.11 + (p % 5) * 0.018
      });
    }
  }
  packetInst.instanceColor.needsUpdate = true;
  root.add(packetInst);

  // Orbit-drag & Raycast click interaction
  let isDragging = false;
  let prevX = 0;
  let prevY = 0;
  let targetRotY = -0.18;
  let targetRotX = 0.14;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    prevX = e.clientX;
    prevY = e.clientY;
  });
  window.addEventListener('pointerup', () => { isDragging = false; });
  canvas.addEventListener('pointermove', (e) => {
    if (isDragging) {
      targetRotY += (e.clientX - prevX) * 0.006;
      targetRotX = Math.max(-0.45, Math.min(0.55, targetRotX + (e.clientY - prevY) * 0.005));
      prevX = e.clientX;
      prevY = e.clientY;
    }
  });
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(nodeMeshes, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.commitIdx;
      selectCommit(idx);
    }
  });

  function selectCommit(idx, note) {
    renderInspector(idx, note);
    nodeMeshes.forEach((m, i) => {
      m.material.emissiveIntensity = i === idx ? 0.72 : 0.14;
    });
  }

  document.querySelectorAll('.dag-pill').forEach((btn, idx) => {
    btn.addEventListener('click', () => selectCommit(idx));
  });

  const btnRollback = document.getElementById('btn-rollback');
  if (btnRollback) {
    btnRollback.addEventListener('click', () => {
      rollbackDirection = -2.8;
      selectCommit(2, 'Rolled back cleanly to snapshot #1041 (git#9fa2c4). Experimental #1042 discarded.');
      setTimeout(() => { rollbackDirection = 1; }, 1100);
    });
  }
  const btnApprove = document.getElementById('btn-approve');
  if (btnApprove) {
    btnApprove.addEventListener('click', () => {
      selectCommit(selectedCommitIdx, `Approved snapshot #${COMMITS[selectedCommitIdx].id} (${COMMITS[selectedCommitIdx].hash}) into working tree.`);
    });
  }

  function resize() {
    const w = canvas.parentElement.clientWidth;
    const h = canvas.parentElement.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  const pt = new THREE.Vector3();
  const camTarget = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    root.rotation.y += (targetRotY - root.rotation.y) * 0.08;
    root.rotation.x += (targetRotX - root.rotation.x) * 0.08;

    const focusX = nodePositions[selectedCommitIdx] * 0.32;
    camTarget.set(focusX, 0.15, 0);
    camera.position.x += (focusX * 1.15 - camera.position.x) * 0.05;
    camera.lookAt(camTarget);

    nodeMeshes.forEach((m, i) => {
      const targetScale = i === selectedCommitIdx ? 1.24 : 0.94;
      m.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
      m.rotation.y = elapsed * 0.45 + i * 0.7;
      m.rotation.z = Math.sin(elapsed * 0.6 + i) * 0.08;
    });

    for (let i = 0; i < packetData.length; i++) {
      const p = packetData[i];
      p.t = (p.t + dt * p.speed * rollbackDirection + 1) % 1;
      curves[p.curveIdx].getPointAt(p.t, pt);
      dummy.position.copy(pt);
      dummy.rotation.set(elapsed * 2, elapsed * 1.4, 0);
      dummy.updateMatrix();
      packetInst.setMatrixAt(i, dummy.matrix);
    }
    packetInst.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  }
  animate();
  selectCommit(2);
})();

/* 3. UI Interactions: Connector filters, FAQ, Copy Snippet, Ask MCP Modal */
document.querySelectorAll('[data-conn-filter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const cat = btn.getAttribute('data-conn-filter');
    document.querySelectorAll('[data-conn-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
    document.querySelectorAll('[data-conn-row]').forEach((row) => {
      row.style.display = cat === 'all' || row.getAttribute('data-conn-row') === cat ? '' : 'none';
    });
  });
});

document.querySelectorAll('.faq-q').forEach((btn) => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    item.classList.toggle('is-open');
    btn.querySelector('span').textContent = item.classList.contains('is-open') ? '−' : '+';
  });
});

const copyBtn = document.getElementById('copy-mcp');
if (copyBtn) {
  copyBtn.addEventListener('click', () => {
    const text = document.getElementById('mcp-snippet').textContent;
    navigator.clipboard?.writeText(text).then(() => {
      copyBtn.textContent = 'Copied';
      setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1600);
    });
  });
}

const modal = document.getElementById('ask-modal');
document.querySelectorAll('[data-open-ask]').forEach((el) => {
  el.addEventListener('click', () => modal?.classList.add('is-open'));
});
document.querySelectorAll('[data-close-ask]').forEach((el) => {
  el.addEventListener('click', () => modal?.classList.remove('is-open'));
});
modal?.addEventListener('click', (e) => {
  if (e.target === modal) modal.classList.remove('is-open');
});
