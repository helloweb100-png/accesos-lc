/* ==========================================================
   ACCESOS LC · script.js
   Cada módulo corre en try/catch: si uno falla, el resto sigue
   y el contenido nunca se queda oculto.
   ========================================================== */

/* ÚNICO lugar donde vive el número de WhatsApp (formato 52 + 10 dígitos) */
const WHATSAPP = "528711427538";

const root = document.documentElement;
root.classList.add("js");

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const safe = (fn) => { try { fn(); } catch (e) { console.warn("módulo:", e); } };
const vh = () => window.innerHeight || document.documentElement.clientHeight;

if (!reduce) root.classList.add("scrub-on");

/* ---------- WhatsApp ---------- */
const waUrl = (msg) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
safe(() => {
  const els = $$("[data-wa]");
  if (!WHATSAPP) {
    $("#waFloat")?.classList.add("off");
    $$("[data-wa-only]").forEach((e) => (e.hidden = true));
    return;
  }
  els.forEach((a) => {
    a.href = waUrl(a.dataset.wa);
    a.target = "_blank";
    a.rel = "noopener";
  });
});

/* ---------- Cargador ---------- */
safe(() => {
  const loader = $("#loader");
  const fg = $("#ldFg");
  const count = $("#ldCount");
  const text = $("#ldText");
  const C = 314;
  const dur = 1200;
  const t0 = performance.now();
  let granted = false;
  const step = (now) => {
    const k = clamp((now - t0) / dur);
    const e = 1 - Math.pow(1 - k, 2);
    if (fg) fg.style.strokeDashoffset = String(C * (1 - e));
    if (count) count.textContent = String(Math.round(e * 100)).padStart(3, "0");
    if (k < 1) requestAnimationFrame(step);
    else if (!granted) {
      granted = true;
      loader?.classList.add("granted");
      if (text) text.textContent = "ACCESO CONCEDIDO";
    }
  };
  requestAnimationFrame(step);
  const finish = () => {
    loader?.classList.add("open");
    root.classList.add("ready");
    setTimeout(() => loader?.remove(), 700);
  };
  setTimeout(finish, 1550);
  setTimeout(() => root.classList.add("ready"), 2400); // respaldo
});

/* ---------- Año ---------- */
safe(() => { const y = $("#year"); if (y) y.textContent = new Date().getFullYear(); });

/* ---------- Menú móvil ---------- */
safe(() => {
  const b = $("#burger"), m = $("#menu");
  const set = (open) => {
    m.classList.toggle("open", open);
    b.setAttribute("aria-expanded", String(open));
    m.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
  };
  b.addEventListener("click", () => set(!m.classList.contains("open")));
  $$("a", m).forEach((a) => a.addEventListener("click", () => set(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
});

/* ---------- Texto del manifiesto separado en palabras ---------- */
let manifestWords = [];
safe(() => {
  const p = $("[data-split]");
  if (!p) return;
  const words = p.textContent.trim().split(/\s+/);
  p.textContent = "";
  words.forEach((w, i) => {
    const s = document.createElement("span");
    s.className = "mw" + (/celular/i.test(w) ? " cy" : "");
    s.textContent = w;
    p.appendChild(s);
    if (i < words.length - 1) p.appendChild(document.createTextNode(" "));
  });
  manifestWords = $$(".mw", p);
});

/* ---------- Revelado con IntersectionObserver + respaldo geométrico ---------- */
const revealEls = [];
safe(() => {
  $$(".sec-head, .lead, .rc-step, .card, .hs-panel, .benefits li, .panel, .tl-item, details, .form, .ccard, .gchip, .mant-copy > *, .gps-copy > *, .zoom-text > *").forEach((el) => {
    if (el.classList.contains("rv")) return;
    el.classList.add("rv");
    revealEls.push(el);
  });
  // stagger de tarjetas
  $$(".bento .card").forEach((c, i) => c.style.setProperty("--d", (i % 4) * 0.06 + "s"));
  $$(".benefits li").forEach((c, i) => c.style.setProperty("--d", i * 0.08 + "s"));
  const show = (el) => el.classList.add("in");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    revealEls.forEach((el) => io.observe(el));
  }
});
const geoReveal = () => {
  const h = vh();
  revealEls.forEach((el) => {
    if (el.classList.contains("in")) return;
    const r = el.getBoundingClientRect();
    if (r.top < h * 0.95 && r.bottom > 0) el.classList.add("in");
  });
};
// ¡Fallo extremo!: a los 9 s revelar todo
setTimeout(() => revealEls.forEach((el) => el.classList.add("in")), 9000);

/* ---------- Utilidades de progreso ---------- */
const viewProgress = (el) => {
  const r = el.getBoundingClientRect(), h = vh();
  return clamp((h - r.top) / (h + r.height));
};
const stickyProgress = (el) => {
  const r = el.getBoundingClientRect();
  const total = r.height - vh();
  return total > 0 ? clamp(-r.top / total) : 0;
};
const inView = (el, m = 0) => { const r = el.getBoundingClientRect(); return r.bottom > -m && r.top < vh() + m; };

/* ---------- Hero: red de nodos + escudo 3D ---------- */
const heroState = { visible: true, px: 0.5, py: 0.5, last: 0 };
safe(() => {
  const hero = $("#inicio"), cv = $("#net");
  if (!hero || !cv) return;
  const ctx = cv.getContext("2d");
  const wrap = $("#shieldWrap");
  let W = 0, H = 0, dpr = 1, nodes = [], pulses = [], lastPulse = 0, mouse = null;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = W < 700 ? 30 : 60;
    nodes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, r: Math.random() * 1.5 + 1 }));
  };
  resize();
  window.addEventListener("resize", resize);
  hero.addEventListener("pointermove", (e) => {
    const b = hero.getBoundingClientRect();
    mouse = { x: e.clientX - b.left, y: e.clientY - b.top };
    heroState.px = mouse.x / b.width; heroState.py = mouse.y / b.height; heroState.last = performance.now();
  });
  hero.addEventListener("pointerleave", () => { mouse = null; });
  window.addEventListener("deviceorientation", (e) => {
    if (e.gamma == null) return;
    heroState.px = clamp(0.5 + e.gamma / 60); heroState.py = clamp(0.5 + (e.beta - 45) / 60); heroState.last = performance.now();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => { heroState.visible = es[0].isIntersecting; }).observe(hero);
  }
  const D = 140;
  const loop = (t) => {
    requestAnimationFrame(loop);
    if (!heroState.visible || document.hidden) return;
    ctx.clearRect(0, 0, W, H);
    nodes.forEach((n) => {
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
      if (mouse) {
        const dx = mouse.x - n.x, dy = mouse.y - n.y, d = Math.hypot(dx, dy);
        if (d < 200 && d > 1) { n.x += (dx / d) * 0.6; n.y += (dy / d) * 0.6; }
      }
    });
    const links = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < D) {
          links.push([a, b]);
          ctx.strokeStyle = `rgba(60,155,255,${(1 - d / D) * 0.35})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    ctx.fillStyle = "rgba(160,205,255,.85)";
    nodes.forEach((n) => { ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 6.283); ctx.fill(); });
    if (t - lastPulse > 1200 && links.length) {
      lastPulse = t;
      pulses.push({ l: links[(Math.random() * links.length) | 0], t0: t });
    }
    pulses = pulses.filter((p) => t - p.t0 < 900);
    pulses.forEach((p) => {
      const k = (t - p.t0) / 900, [a, b] = p.l;
      const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
      ctx.strokeStyle = "rgba(120,200,255,.9)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const g = ctx.createRadialGradient(x, y, 0, x, y, 14);
      g.addColorStop(0, "rgba(160,220,255,1)"); g.addColorStop(1, "rgba(60,155,255,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 14, 0, 6.283); ctx.fill();
    });
    // inclinación del escudo 3D
    if (wrap && !reduce) {
      let rx, ry;
      if (performance.now() - heroState.last < 2500) {
        ry = (heroState.px - 0.5) * 24; rx = -(heroState.py - 0.5) * 24;
      } else {
        ry = Math.sin(t / 1800) * 12; rx = Math.cos(t / 2300) * 7;
      }
      wrap.style.setProperty("--ry", ry.toFixed(2) + "deg");
      wrap.style.setProperty("--rx", rx.toFixed(2) + "deg");
    }
  };
  if (reduce) { // un solo cuadro estático
    heroState.visible = true; loop(0); heroState.visible = false;
  } else requestAnimationFrame(loop);
});

/* ---------- Efectos con tarjetas: spotlight + tilt ---------- */
safe(() => {
  if (!window.matchMedia("(pointer:fine)").matches) return;
  $$(".card").forEach((c) => {
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      c.style.setProperty("--mx", x + "px"); c.style.setProperty("--my", y + "px");
      if (!reduce) c.style.transform = `perspective(900px) rotateX(${((y / r.height) - 0.5) * -5}deg) rotateY(${((x / r.width) - 0.5) * 5}deg)`;
    });
    c.addEventListener("pointerleave", () => { c.style.transform = ""; });
  });
});

/* ---------- Recorrido sticky ---------- */
const rc = {};
safe(() => {
  rc.sec = $("#recorrido");
  if (!rc.sec) return;
  ["car", "pluma", "gateA", "gateB", "led", "hud1", "hud2", "plateTxt", "bracket", "waves", "cam", "phaseTxt", "beamPoly"].forEach((id) => (rc[id] = document.getElementById(id)));
  rc.steps = $$(".rc-step", rc.sec);
  rc.cta = $(".rc-cta", rc.sec);
  rc.plate = "ABC-1234";
  rc.names = ["01 · DETECTA", "02 · IDENTIFICA", "03 · AUTORIZA", "04 · ABRE"];
  rc.draw = (p) => {
    let tx, op = 1;
    if (p < 0.25) tx = -320 + (p / 0.25) * 310;
    else if (p < 0.85) tx = -10;
    else { tx = -10 + ((p - 0.85) / 0.15) * 1010; if (p > 0.93) op = 1 - (p - 0.93) / 0.07; }
    rc.car.style.transform = `translateX(${tx}px)`;
    rc.car.style.opacity = String(clamp(op));
    rc.pluma.style.transform = `rotate(${-80 * clamp((p - 0.75) / 0.1)}deg)`;
    const g = clamp((p - 0.78) / 0.12);
    rc.gateA.style.transform = `translateX(${-g * 120}px)`;
    rc.gateB.style.transform = `translateX(${g * 120}px)`;
    rc.led.setAttribute("fill", p >= 0.5 ? "#25D366" : "#E5372F");
    rc.cam.style.transform = `rotate(${22 - clamp(p / 0.3) * 30}deg)`;
    rc.waves.style.opacity = p < 0.5 ? "1" : "0.2";
    rc.hud1.style.opacity = p >= 0.25 && p < 0.97 ? "1" : "0";
    rc.hud2.style.opacity = p >= 0.5 && p < 0.97 ? "1" : "0";
    rc.bracket.style.opacity = p >= 0.25 && p < 0.75 ? "1" : "0";
    const n = Math.round(clamp((p - 0.25) / 0.2) * rc.plate.length);
    rc.plateTxt.textContent = rc.plate.slice(0, Math.max(n, 0)) || "—";
    const idx = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3;
    rc.phaseTxt.textContent = rc.names[idx];
    rc.steps.forEach((s, i) => s.classList.toggle("act", i === idx));
    rc.cta?.classList.toggle("show", p > 0.9);
  };
  if (reduce) { rc.draw(0.85); rc.steps.forEach((s) => s.classList.remove("act")); }
  else rc.draw(stickyProgress(rc.sec));
});

/* ---------- Zoom de instalaciones ---------- */
const zm = {};
safe(() => {
  zm.sec = $("#instalaciones");
  if (!zm.sec) return;
  zm.media = $(".zoom-media", zm.sec);
  zm.text = $(".zoom-text", zm.sec);
  zm.draw = () => {
    const p = stickyProgress(zm.sec);
    const z = clamp(p / 0.55);
    zm.media.style.setProperty("--in", ((1 - z) * 8).toFixed(2) + "%");
    zm.media.style.setProperty("--rd", ((1 - z) * 32).toFixed(1) + "px");
    zm.text.style.setProperty("--zt", String(clamp((p - 0.1) / 0.4)));
    zm.sec.classList.toggle("show", p > 0.7);
  };
  if (reduce) { zm.sec.classList.add("show"); }
  else zm.draw();
});

/* ---------- Catálogo horizontal (solo escritorio) ---------- */
const hs = {};
safe(() => {
  hs.sec = $("#equipos"); hs.track = $("#hsTrack");
  if (!hs.sec || !hs.track) return;
  hs.mq = window.matchMedia("(min-width:900px)");
  hs.draw = () => {
    if (reduce || !hs.mq.matches) { hs.sec.style.removeProperty("--hx"); return; }
    const dist = Math.max(0, hs.track.scrollWidth - window.innerWidth);
    hs.sec.style.setProperty("--hx", (stickyProgress(hs.sec) * dist).toFixed(1));
  };
  hs.draw();
});
// la variable --hx se lee desde .hs-track, pero la escribimos en la sección: la heredan los hijos
// (las custom properties heredan), así no hace falta tocar la pista en cada cuadro.

/* ---------- Parallax, GPS, línea de tiempo, manifiesto ---------- */
const pars = [];
safe(() => { $$(".par").forEach((el) => pars.push({ el, s: parseFloat(el.dataset.speed) || 0.1 })); });
const gpsSec = $("#gps"), tlEl = $("#tl"), hero = $("#inicio"), manifest = $(".manifest-text");
const tlItems = tlEl ? $$(".tl-item", tlEl) : [];
const tlLine = tlEl ? $(".tl-line", tlEl) : null;
const tlDone = new Set();

const drawParallax = () => {
  if (reduce) return;
  const h = vh();
  pars.forEach(({ el, s }) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < -200 || r.top > h + 200) return;
    const c = r.top + r.height / 2 - h / 2;
    el.style.setProperty("--py", (-c * s).toFixed(1));
  });
};
const drawMisc = () => {
  if (hero) {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty("--hp", clamp(-r.top / (r.height * 0.9)).toFixed(3));
  }
  if (gpsSec && inView(gpsSec, 200)) {
    const vp = reduce ? 1 : clamp(viewProgress(gpsSec) * 1.7 - 0.15);
    gpsSec.style.setProperty("--vp", vp.toFixed(3));
  }
  if (tlEl && !reduce && inView(tlEl, 100)) {
    const r = tlEl.getBoundingClientRect();
    const p = clamp((vh() * 0.62 - r.top) / r.height);
    tlEl.style.setProperty("--p", p.toFixed(3));
    tlItems.forEach((it, i) => {
      const ir = it.getBoundingClientRect();
      const on = ir.top < vh() * 0.62;
      it.classList.toggle("on", on);
      if (on && !tlDone.has(i)) {
        tlDone.add(i);
        if (window.anime) {
          const node = $(".tl-node", it);
          window.anime({ targets: node, scale: [0.5, 1], rotate: [-120, 0], duration: 700, easing: "easeOutBack" });
        }
      }
    });
  } else if (reduce) { tlItems.forEach((it) => it.classList.add("on")); }
  if (manifest && manifestWords.length && !reduce && inView(manifest, 100)) {
    const r = manifest.getBoundingClientRect(), h = vh();
    const p = clamp((h * 0.85 - r.top) / (h * 0.45 + r.height));
    const lit = p * (manifestWords.length + 3);
    manifestWords.forEach((w, i) => { w.style.opacity = (0.15 + 0.85 * clamp(lit - i)).toFixed(2); });
  }
};

/* ---------- Bucle de scroll central ---------- */
const header = $("#header"), progress = $("#progress"), waFloat = $("#waFloat");
let ticking = false, hintShown = false;
const onScroll = () => {
  safe(() => {
    const y = window.scrollY, max = document.documentElement.scrollHeight - vh();
    progress.style.setProperty("--scroll", max > 0 ? (y / max).toFixed(4) : 0);
    header.classList.toggle("stuck", y > 20);
    if (!hintShown && max > 0 && y / max > 0.4) { hintShown = true; waFloat.classList.add("hint"); setTimeout(() => waFloat.classList.remove("hint"), 5000); }
  });
  safe(() => { if (rc.sec && !reduce && inView(rc.sec, 200)) rc.draw(stickyProgress(rc.sec)); });
  safe(() => { if (zm.sec && !reduce && inView(zm.sec, 200)) zm.draw(); });
  safe(() => { if (hs.sec && inView(hs.sec, 200)) hs.draw(); });
  safe(drawMisc);
  safe(drawParallax);
  safe(geoReveal);
  ticking = false;
};
const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
window.addEventListener("scroll", req, { passive: true });
window.addEventListener("resize", req);
window.addEventListener("load", () => { req(); setTimeout(req, 2000); });
setTimeout(() => { req(); }, 300);
setTimeout(() => { geoReveal(); }, 2000);
req();
// hotspots tocables en móvil: mostrar etiqueta al tocar
safe(() => {
  $$(".hot").forEach((h) => h.addEventListener("click", () => { $$(".hot").forEach((o) => o !== h && o.classList.remove("on")); h.classList.toggle("on"); }));
});

/* ---------- Pestañas + QR + tipeo ---------- */
safe(() => {
  // QR decorativo 21×21
  const g = $("#qrCells");
  if (g) {
    const N = 21, S = 8; let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const inFinder = (x, y) => (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
    let out = "";
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!inFinder(x, y) && rnd() > 0.52) out += `<rect x="${x * S}" y="${y * S}" width="${S - 1}" height="${S - 1}" fill="#EAF0FB"/>`;
    }
    [[0, 0], [14, 0], [0, 14]].forEach(([fx, fy]) => {
      out += `<rect x="${fx * S}" y="${fy * S}" width="${7 * S - 1}" height="${7 * S - 1}" fill="none" stroke="#EAF0FB" stroke-width="${S - 1}"/><rect x="${(fx + 2) * S}" y="${(fy + 2) * S}" width="${3 * S - 1}" height="${3 * S - 1}" fill="#3C9BFF"/>`;
    });
    g.innerHTML = out;
    g.setAttribute("transform", "translate(66 40) scale(.8)");
  }
  const tabs = $$("[role=tab]", $("#tabs")), panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
  let cur = 0, auto = true;
  const sel = (i, user) => {
    if (user) auto = false;
    cur = i;
    tabs.forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => { p.hidden = k !== i; });
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => sel(i, true));
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { sel((i + 1) % 3, true); tabs[(i + 1) % 3].focus(); }
      if (e.key === "ArrowLeft") { sel((i + 2) % 3, true); tabs[(i + 2) % 3].focus(); }
    });
  });
  sel(0);
  if (!reduce) setInterval(() => { if (auto && !document.hidden && inView($("#tabs"))) sel((cur + 1) % 3); }, 6000);
});
safe(() => {
  // tipeo de la placa en bucle
  const els = $$("[data-type]");
  if (reduce) return;
  els.forEach((el) => {
    const txt = el.dataset.type; let i = 0, hold = 0;
    setInterval(() => {
      if (!inView(el)) return;
      if (i <= txt.length) { el.textContent = txt.slice(0, i) || " "; i++; }
      else if (++hold > 10) { i = 0; hold = 0; }
    }, 180);
  });
});

/* ---------- Acordeón "Para quién" ---------- */
safe(() => {
  const panels = $$("#acc .panel");
  const open = (p) => panels.forEach((x) => x.classList.toggle("is-open", x === p));
  panels.forEach((p) => {
    p.addEventListener("click", () => open(p));
    p.addEventListener("focus", () => open(p));
    p.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(p); } });
    p.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && window.innerWidth >= 900) open(p); });
  });
});

/* ---------- FAQ animado ---------- */
safe(() => {
  $$(".faq-list details").forEach((d) => {
    const s = $("summary", d), a = $(".ans", d);
    s.addEventListener("click", (e) => {
      e.preventDefault();
      if (reduce || !a.animate) { d.open = !d.open; return; }
      if (d.open) {
        const h = a.offsetHeight;
        const an = a.animate([{ height: h + "px" }, { height: "0px" }], { duration: 350, easing: "ease" });
        an.onfinish = () => { d.open = false; };
      } else {
        d.open = true;
        const h = a.offsetHeight;
        a.animate([{ height: "0px" }, { height: h + "px" }], { duration: 400, easing: "cubic-bezier(.16,1,.3,1)" });
      }
    });
  });
});

/* ---------- Formulario → WhatsApp ---------- */
safe(() => {
  const f = $("#form"), note = $("#formNote");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!WHATSAPP) return;
    const d = new FormData(f);
    const nombre = (d.get("nombre") || "").toString().trim();
    if (!nombre) { note.style.color = "#FFB320"; note.textContent = "Escribe tu nombre para continuar."; f.nombre.focus(); return; }
    const tel = (d.get("tel") || "").toString().trim();
    const msg = (d.get("mensaje") || "").toString().trim();
    const text = `Hola Accesos LC, soy ${nombre}. Me interesa: ${d.get("servicio")}.` + (tel ? ` Mi teléfono: ${tel}.` : "") + (msg ? ` Detalles: ${msg}` : "");
    note.style.color = "";
    note.textContent = "Abriendo WhatsApp…";
    window.open(waUrl(text), "_blank", "noopener");
  });
});

/* ---------- Lightbox del folleto ---------- */
safe(() => {
  const lb = $("#lightbox"), openB = $("#openFolleto"), closeB = $("#lbClose");
  const close = () => { lb.hidden = true; document.body.style.overflow = ""; openB?.focus(); };
  openB?.addEventListener("click", () => { lb.hidden = false; document.body.style.overflow = "hidden"; closeB.focus(); });
  closeB.addEventListener("click", close);
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target.classList.contains("lb-scroll")) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !lb.hidden) close(); });
});

/* ---------- Pausa de animaciones CSS fuera de pantalla no necesaria; WhatsApp flotante a los 6 s ---------- */
setTimeout(() => { if (!hintShown) { hintShown = true; waFloat?.classList.add("hint"); setTimeout(() => waFloat?.classList.remove("hint"), 5000); } }, 6000);
