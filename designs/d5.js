import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

let pulseStrength = 0;
let activeStreamColor = new THREE.Color('#c4ff3e');

(function initVortexField() {
  const canvas = document.getElementById('vortex-canvas');
  if (!canvas) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (e) {
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 100);
  camera.position.set(0, 1.4, 7.2);
  camera.lookAt(0, 0, 0);

  // Subtle spatial wireframe tunnel rings
  const ringGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(2.2 + i * 0.55, 2.22 + i * 0.55, 48),
      new THREE.MeshBasicMaterial({ color: 0x1d232c, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    r.position.z = -i * 1.1;
    ringGroup.add(r);
  }
  scene.add(ringGroup);

  // 4,200 Custom GLSL Force-Field Particles across 3 Model Streams
  const COUNT = 4200;
  const positions = new Float32Array(COUNT * 3);
  const seeds = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);

  const palette = [
    new THREE.Color('#ff7b54'), // Claude coral
    new THREE.Color('#c4ff3e'), // GPT acid lime
    new THREE.Color('#00e5ff')  // Gemini electric cyan
  ];

  for (let i = 0; i < COUNT; i++) {
    const stream = i % 3;
    const angle = (i / COUNT) * Math.PI * 18 + (stream * Math.PI * 2) / 3;
    const radius = 0.7 + ((i * 17) % 100) / 100 * 3.4;
    const z = (((i * 31) % 100) / 100 - 0.5) * 7.5;

    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = Math.sin(angle) * radius * 0.68;
    positions[i * 3 + 2] = z;

    seeds[i * 3] = angle;
    seeds[i * 3 + 1] = radius;
    seeds[i * 3 + 2] = 0.5 + (i % 7) * 0.12;

    const c = palette[stream];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const uniforms = {
    u_time: { value: 0 },
    u_mouse: { value: new THREE.Vector2(0, 0) },
    u_pulse: { value: 0 },
    u_tint: { value: activeStreamColor },
    u_pixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aSeed;
      attribute vec3 aColor;
      varying vec3 vColor;
      varying float vAlpha;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform float u_pulse;
      uniform vec3 u_tint;
      uniform float u_pixelRatio;

      void main() {
        float t = u_time * 0.45 * aSeed.z;
        float angle = aSeed.x + t + position.z * 0.28;
        float r = aSeed.y + sin(u_time * 1.4 + aSeed.x) * 0.16 + u_pulse * 0.45;

        vec3 p = vec3(
          cos(angle) * r,
          sin(angle) * r * 0.65,
          mod(position.z + u_time * 0.8 + 3.75, 7.5) - 3.75
        );

        // Cursor gravitational deflection
        vec2 delta = p.xy - u_mouse * 3.2;
        float dist = length(delta);
        float push = smoothstep(2.2, 0.0, dist) * 0.75;
        p.xy += normalize(delta + 0.0001) * push;

        vColor = mix(aColor, u_tint, u_pulse * 0.65);
        vAlpha = smoothstep(-3.75, -1.0, p.z) * (1.0 - smoothstep(1.8, 3.75, p.z));

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = (18.0 + u_pulse * 12.0) * u_pixelRatio / max(-mvPosition.z, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(vColor, glow * vAlpha * 0.85);
      }
    `
  });

  const points = new THREE.Points(geo, mat);
  points.position.x = 1.65;
  scene.add(points);

  const mouseTarget = new THREE.Vector2(0, 0);
  window.addEventListener('pointermove', (e) => {
    mouseTarget.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    mouseTarget.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
  });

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
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    uniforms.u_time.value = t;
    uniforms.u_mouse.value.lerp(mouseTarget, 0.06);
    pulseStrength *= 0.93;
    uniforms.u_pulse.value = pulseStrength;
    uniforms.u_tint.value.lerp(activeStreamColor, 0.1);
    ringGroup.rotation.z = t * 0.08;
    renderer.render(scene, camera);
  }
  animate();
})();

/* Interactive Multi-Model Diff Playground */
const PROPOSALS = {
  claude: {
    color: '#ff7b54',
    meta: 'MODEL: claude-3.7-sonnet | LATENCY: 45ms | CHECKSUM: 9fa2c4',
    code: [
      '@@ schema.prisma · snapshot #1041 @@',
      '+ model WaitlistSeat {',
      '+   id        String   @id @default(uuid())',
      '+   email     String   @unique',
      '+   confirmed Boolean  @default(false)',
      '+ }'
    ].join('\n'),
    note: 'Claude proposed the schema directly from PostgreSQL localhost:5432 introspection (3ms).'
  },
  gpt: {
    color: '#c4ff3e',
    meta: 'MODEL: openai-o3-mini | LATENCY: 52ms | REDIS: 1.2ms',
    code: [
      '@@ api/waitlist.ts · snapshot #1041 @@',
      '- if (hits.get(ip) > 5) return res.status(429);',
      '+ const allowed = await redis.incrWindow(ip, 60);',
      '+ if (!allowed) return res.status(429).json({ error: "rate_limited" });',
      '  await db.waitlist.upsert({ email });'
    ].join('\n'),
    note: 'GPT o3-mini read Claude’s schema automatically over MCP—zero manual copy/paste.'
  },
  gemini: {
    color: '#00e5ff',
    meta: 'MODEL: gemini-2.0-flash | SYNC: 14ms | ENCLAVE: AES-GCM-256',
    code: [
      '@@ worker/confirm.ts · snapshot #1041 @@',
      '+ const sealed = aesGcm256.seal(token, ephemeralKey);',
      '+ await mailer.sendConfirmation(email, sealed);',
      '- process.env.RAW_TOKEN_CACHE = token;',
      '  // key zeroed automatically on worker exit'
    ].join('\n'),
    note: 'Gemini sealed confirmation tokens in transient workers under AES-GCM-256.'
  },
  rollback: {
    color: '#f8fafc',
    meta: 'SNAPSHOT: #1040 RESTORED | TELEMETRY: ZERO',
    code: [
      '$ indchat rollback --to #1040',
      '[ok] working tree restored to git#4e71b9',
      '[ok] 3 active MCP clients notified in 14ms',
      '[ok] append-only audit log preserved'
    ].join('\n'),
    note: 'One click restores any earlier snapshot across your repository and active model contexts.'
  }
};

const playCode = document.getElementById('play-code');
const playMeta = document.getElementById('play-meta');
const playNote = document.getElementById('play-note');

document.querySelectorAll('[data-play]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const k = btn.getAttribute('data-play');
    const p = PROPOSALS[k];
    if (!p) return;
    document.querySelectorAll('[data-play]').forEach((b) => b.classList.toggle('is-active', b === btn));
    if (playCode) playCode.textContent = p.code;
    if (playMeta) playMeta.textContent = p.meta;
    if (playNote) playNote.textContent = p.note;
    activeStreamColor.set(p.color);
    pulseStrength = 1.0;
  });
});
