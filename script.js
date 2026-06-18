/* ============================================================
   ÆFLOW v2 — script.js
   Layered: (1) core works everywhere & with JS-only,
            (2) desktop enhancement layer loads heavy libs
                only when (min-width:768px && pointer:fine && !reduced-motion).
   ============================================================ */
(() => {
  'use strict';

  const mqDesktop = matchMedia('(min-width: 768px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fineMouse = matchMedia('(pointer: fine)').matches;
  const isDesktop = mqDesktop.matches;

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* --------------------------------------------------------
     1. Reveal on scroll (IntersectionObserver) — universal
     -------------------------------------------------------- */
  function initReveals() {
    const els = $$('.reveal, .step');
    if (!('IntersectionObserver' in window) || reducedMotion) {
      els.forEach((el) => el.classList.add('in-view'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in-view');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
    );
    els.forEach((el) => io.observe(el));
  }

  /* --------------------------------------------------------
     2. Count-up stats — universal (runs once in view)
     -------------------------------------------------------- */
  function initCounters() {
    const nums = $$('.stat__num[data-count]');
    if (!nums.length) return;

    const animate = (el) => {
      const raw = el.dataset.count;
      const suffix = el.dataset.suffix || '';
      // Non-numeric tokens (e.g. "1-3", "24/7") just fade their final value in.
      if (!/^\d+$/.test(raw)) {
        el.textContent = raw + suffix;
        return;
      }
      if (reducedMotion) { el.textContent = raw + suffix; return; }
      const target = parseInt(raw, 10);
      const dur = 1400;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if (!('IntersectionObserver' in window)) {
      nums.forEach((el) => animate(el));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) { animate(e.target); io.unobserve(e.target); }
        });
      },
      { threshold: 0.6 }
    );
    nums.forEach((el) => io.observe(el));
  }

  /* --------------------------------------------------------
     3. Nav scroll state — universal
     -------------------------------------------------------- */
  function initNavState() {
    const wrap = $('.nav-wrap');
    if (!wrap) return;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        wrap.classList.toggle('scrolled', window.scrollY > 80);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* --------------------------------------------------------
     4. Mobile hamburger menu — universal
     -------------------------------------------------------- */
  function initMobileMenu() {
    const burger = $('.nav__burger');
    const menu = $('.mobile-menu');
    if (!burger || !menu) return;

    const close = () => {
      menu.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      setTimeout(() => { if (!menu.classList.contains('open')) menu.hidden = true; }, 320);
    };
    const open = () => {
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add('open'));
      burger.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    };
    burger.addEventListener('click', () => {
      burger.getAttribute('aria-expanded') === 'true' ? close() : open();
    });
    $$('a', menu).forEach((a) => a.addEventListener('click', close));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  /* --------------------------------------------------------
     5. Form UX — universal
        No backend: validates, then hands off to Telegram with
        a prefilled message (clipboard) + success state.
        TODO: swap to a real endpoint (Formspree/own API) later.
     -------------------------------------------------------- */
  function initForm() {
    const form = $('.form');
    if (!form) return;
    const status = $('.form__status', form);
    const TG = 'https://t.me/tdv_al';

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      // form.name would collide with HTMLFormElement.name — use the controls collection.
      const name = form.elements.namedItem('name').value.trim();
      const contact = form.elements.namedItem('contact').value.trim();
      const message = form.elements.namedItem('message').value.trim();

      if (!name || !contact || !message) {
        status.textContent = 'Заполните все поля, пожалуйста.';
        status.classList.add('error');
        return;
      }
      status.classList.remove('error');

      const text = `Заявка с сайта ÆFLOW\nИмя: ${name}\nКонтакт: ${contact}\nСообщение: ${message}`;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          status.textContent = 'Заявка скопирована — открываю Telegram, вставьте её в чат.';
        } else {
          status.textContent = 'Открываю Telegram — напишите детали в чат.';
        }
      } catch {
        status.textContent = 'Открываю Telegram — напишите детали в чат.';
      }
      window.open(TG, '_blank', 'noopener');
      form.reset();
    });
  }

  /* --------------------------------------------------------
     6. Hero title line reveal — universal trigger
     -------------------------------------------------------- */
  function initHeroTitle() {
    const hero = $('.hero');
    const lines = $$('.hero__title .line');
    if (!hero || !lines.length) return;
    // Wrap each line's text in an inner span for translateY mask.
    lines.forEach((line) => {
      const span = document.createElement('span');
      span.textContent = line.textContent;
      line.textContent = '';
      line.appendChild(span);
    });
    if (reducedMotion) { hero.classList.add('lines-in'); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('lines-in')));
  }

  /* --------------------------------------------------------
     7. Vertical timeline fill (mobile) — universal, cheap
     -------------------------------------------------------- */
  function initTimelineFill() {
    const timeline = $('.timeline');
    const fill = $('.timeline__fill');
    if (!timeline || !fill || reducedMotion) return;
    const dots = $$('.step__dot');

    let ticking = false;
    const update = () => {
      ticking = false;
      const r = timeline.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = r.height + vh * 0.4;
      const progressed = Math.min(Math.max(vh * 0.8 - r.top, 0), total);
      const p = total > 0 ? Math.min(progressed / total, 1) : 0;
      const horizontal = mqDesktop.matches;
      fill.style.transform = `${horizontal ? 'scaleX' : 'scaleY'}(${p})`;

      // Fill each dot when the line front (derived from p, no reflow) reaches its center.
      const front = horizontal ? r.left + p * r.width : r.top + p * r.height;
      dots.forEach((dot) => {
        const d = dot.getBoundingClientRect();
        const center = horizontal ? d.left + d.width / 2 : d.top + d.height / 2;
        dot.classList.toggle('is-filled', center <= front);
      });
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  /* ============================================================
     DESKTOP ENHANCEMENT LAYER
     Loaded only on desktop + fine pointer + motion allowed.
     ============================================================ */
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  /* 8. Custom cursor */
  function initCursor() {
    if (!fineMouse) return;
    const cursor = $('.cursor');
    const dot = $('.cursor__dot');
    const ring = $('.cursor__ring');
    const label = $('.cursor__label');
    if (!cursor) return;
    document.body.classList.add('has-cursor');

    let mx = innerWidth / 2, my = innerHeight / 2;
    let rx = mx, ry = my;
    window.addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px)`;
    });
    const raf = () => {
      rx = lerp(rx, mx, 0.18);
      ry = lerp(ry, my, 0.18);
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(raf);
    };
    raf();

    $$('[data-cursor]').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        cursor.classList.add('is-active');
        label.textContent = el.dataset.cursor || '';
      });
      el.addEventListener('mouseleave', () => cursor.classList.remove('is-active'));
    });
  }

  /* 9. Magnetic buttons */
  function initMagnetic() {
    if (!fineMouse) return;
    $$('.magnetic').forEach((el) => {
      const strength = 0.35;
      const radius = 80;
      let raf = null, tx = 0, ty = 0, cx = 0, cy = 0;
      const animate = () => {
        cx = lerp(cx, tx, 0.2); cy = lerp(cy, ty, 0.2);
        el.style.transform = `translate(${cx}px, ${cy}px)`;
        if (Math.abs(cx - tx) > 0.1 || Math.abs(cy - ty) > 0.1) raf = requestAnimationFrame(animate);
        else raf = null;
      };
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        if (Math.hypot(dx, dy) < radius + Math.max(r.width, r.height) / 2) {
          tx = dx * strength; ty = dy * strength;
          if (!raf) raf = requestAnimationFrame(animate);
        }
      });
      el.addEventListener('mouseleave', () => {
        tx = 0; ty = 0;
        if (!raf) raf = requestAnimationFrame(animate);
      });
    });
  }

  /* 10. Card perspective tilt toward cursor */
  function initTilt() {
    if (!fineMouse) return;
    $$('.tilt').forEach((card) => {
      const max = 6; // degrees
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform =
          `translateY(-8px) perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }

  /* 11. Three.js biomorphic hero */
  function initThree() {
    const THREE = window.THREE;
    const canvas = $('.hero__canvas');
    const hero = $('.hero');
    if (!THREE || !canvas || !hero) return;
    hero.classList.add('webgl');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 7;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas, alpha: true, antialias: true, powerPreference: 'low-power',
      });
    } catch (e) { hero.classList.remove('webgl'); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));

    const vert = `
      varying vec3 vNormal; varying vec3 vPos; uniform float uTime;
      // classic 3D simplex noise (Ashima)
      vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x,289.0);}
      vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
      float snoise(vec3 v){
        const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0,0.5,1.0,2.0);
        vec3 i  = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
        vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g; vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
        vec3 x1 = x0 - i1 + 1.0*C.xxx; vec3 x2 = x0 - i2 + 2.0*C.xxx; vec3 x3 = x0 - 1.0 + 3.0*C.xxx;
        i = mod(i,289.0);
        vec4 p = permute(permute(permute(i.z + vec4(0.0,i1.z,i2.z,1.0)) + i.y + vec4(0.0,i1.y,i2.y,1.0)) + i.x + vec4(0.0,i1.x,i2.x,1.0));
        float n_=1.0/7.0; vec3 ns=n_*D.wyz-D.xzx;
        vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
        vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
        vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
        vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
        vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
        vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
        vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
        p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
        vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
        return 42.0*dot(m*m, vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
      }
      void main(){
        vNormal = normal;
        float n = snoise(normal * 1.4 + uTime * 0.25);
        vec3 pos = position + normal * n * 0.28;
        vPos = pos;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }`;
    const frag = `
      varying vec3 vNormal; varying vec3 vPos;
      uniform vec3 uColorA; uniform vec3 uColorB; uniform float uOpacity;
      void main(){
        float fres = pow(1.0 - abs(dot(normalize(vNormal), vec3(0.0,0.0,1.0))), 2.0);
        float mixv = clamp(vPos.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uColorA, uColorB, mixv);
        col += fres * 0.5;
        gl_FragColor = vec4(col, uOpacity * (0.4 + fres * 0.6));
      }`;

    const green = new THREE.Color('#4A7C45');
    const grass = new THREE.Color('#A8C49A');
    const water = new THREE.Color('#6BA3C5');

    const geo = new THREE.IcosahedronGeometry(1, 24);
    const blobs = [];
    const defs = [
      { pos: [-2.6, 0.8, 0],   scale: 1.5, a: water, b: grass, op: 0.55, speed: 0.5 },
      { pos: [2.7, -0.6, -1],  scale: 1.9, a: grass, b: water, op: 0.45, speed: 0.4 },
      { pos: [0.4, 1.6, -2],   scale: 1.2, a: green, b: water, op: 0.4,  speed: 0.6 },
      { pos: [1.2, -1.7, 0.5], scale: 1.0, a: water, b: green, op: 0.5,  speed: 0.55 },
    ];
    defs.forEach((d) => {
      const mat = new THREE.ShaderMaterial({
        vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false,
        uniforms: {
          uTime: { value: Math.random() * 10 },
          uColorA: { value: d.a }, uColorB: { value: d.b },
          uOpacity: { value: d.op },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...d.pos);
      mesh.scale.setScalar(d.scale);
      mesh.userData = { base: [...d.pos], speed: d.speed, phase: Math.random() * 6.28 };
      scene.add(mesh);
      blobs.push(mesh);
    });

    const resize = () => {
      const w = hero.clientWidth, h = hero.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    let tx = 0, ty = 0, cx = 0, cy = 0;
    window.addEventListener('mousemove', (e) => {
      tx = (e.clientX / innerWidth - 0.5) * 2;
      ty = (e.clientY / innerHeight - 0.5) * 2;
    });

    let running = true;
    document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) animate(); });

    const clock = new THREE.Clock();
    function animate() {
      if (!running) return;
      const t = clock.getElapsedTime();
      cx = lerp(cx, tx, 0.04); cy = lerp(cy, ty, 0.04);
      blobs.forEach((m, i) => {
        m.material.uniforms.uTime.value = t * m.userData.speed + m.userData.phase;
        const [bx, by, bz] = m.userData.base;
        m.position.x = bx + Math.sin(t * 0.3 + i) * 0.25 + cx * 0.6;
        m.position.y = by + Math.cos(t * 0.25 + i) * 0.25 - cy * 0.6;
        m.rotation.y = t * 0.1 * m.userData.speed;
        m.rotation.x = t * 0.06;
      });
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    }
    animate();
  }

  /* --------------------------------------------------------
     Boot
     -------------------------------------------------------- */
  function bootCore() {
    initHeroTitle();
    initReveals();
    initCounters();
    initNavState();
    initMobileMenu();
    initForm();
    initTimelineFill();
  }

  async function bootDesktop() {
    if (!isDesktop || reducedMotion) return;
    initCursor();
    initMagnetic();
    initTilt();

    // Native browser scroll — no smooth-scroll lib. Load Three.js hero only.
    await loadScript('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js')
      .then(initThree).catch(() => {});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { bootCore(); bootDesktop(); });
  } else {
    bootCore(); bootDesktop();
  }

  // Footer year
  const yearEl = document.querySelector('.footer__year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
