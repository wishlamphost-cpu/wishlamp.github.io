// WISHLAMP Observatory — Interactive Star Map & Zero-Cost Kindness Engine
(() => {
  "use strict";

  const STORAGE_KEY = "wishlamp-observatory-v2";
  const STARTING_BALANCE = 100;
  const CATEGORIES = ["Learning", "Creative", "Wellbeing", "Community", "Everyday", "Other"];
  const HELP_TYPES = ["Skill", "Time", "Item"];
  const HUES = {
    gold: { hex: "#f4c46c", glow: "rgba(244, 196, 108, 0.85)", soft: "rgba(244, 196, 108, 0.22)" },
    rose: { hex: "#f28fb0", glow: "rgba(242, 143, 176, 0.85)", soft: "rgba(242, 143, 176, 0.22)" },
    mint: { hex: "#7ee2b8", glow: "rgba(126, 226, 184, 0.85)", soft: "rgba(126, 226, 184, 0.22)" }
  };

  const ADJECTIVES = ["Velvet", "Mossy", "Quiet", "Silver", "Amber", "Solar", "Misty", "Lumen", "Boreal"];
  const NOUNS = ["Comet", "Fern", "Atlas", "Finch", "Orbit", "Harbor", "Lantern", "Drift", "Spire"];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function randomAlias() {
    const a = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const b = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    return `${a} ${b}`;
  }

  function makeStarterState() {
    return {
      balance: STARTING_BALANCE,
      wishes: [
        {
          id: "wish-sewing", alias: "Mossy Comet", category: "Learning", hue: "mint",
          title: "Learn to mend and make",
          story: "I'd love to learn basic hand-sewing and visible mending so I can repair well-loved clothes instead of tossing them.",
          target: 60, stars: 38, helpNeeded: "Beginner stitch or pattern recommendations",
          whispers: [
            { from: "Silver Lantern", text: "Sashiko stitching is super forgiving and joyful to learn!" }
          ],
          createdAt: 1001
        },
        {
          id: "wish-garden", alias: "Quiet Fern", category: "Community", hue: "gold",
          title: "A pocket neighborhood herb corner",
          story: "Dreaming of turning a neglected concrete strip by our block into a shared planter box with rosemary, mint, and marigolds.",
          target: 80, stars: 64, helpNeeded: "Ideas for hardy container herbs",
          whispers: [
            { from: "Boreal Finch", text: "Mint and thyme thrive almost anywhere—rooting for your block!" }
          ],
          createdAt: 1002
        },
        {
          id: "wish-music", alias: "Bluebird Atlas", category: "Creative", hue: "rose",
          title: "Finish my first ambient piano piece",
          story: "I've been practicing twenty minutes every night after work and want the courage to record one complete song from start to finish.",
          target: 50, stars: 22, helpNeeded: "",
          whispers: [],
          createdAt: 1003
        },
        {
          id: "wish-calm", alias: "Lumen Harbor", category: "Wellbeing", hue: "mint",
          title: "30 mornings without phone scrolling",
          story: "Building a gentler morning routine with tea, stretching, and ten pages of a real book before looking at any screen.",
          target: 40, stars: 35, helpNeeded: "Cozy book suggestions",
          whispers: [
            { from: "Velvet Orbit", text: "Day one is the hardest—you're already almost at your goal!" }
          ],
          createdAt: 1004
        }
      ],
      helpPosts: [
        {
          id: "help-repair", alias: "Kindly Finch", intent: "Offering", type: "Skill", category: "Everyday",
          title: "Happy to walk through basic clothing repair stitches",
          details: "I can explain backstitch, blanket stitch, and simple darning step by step. Zero judgment for total beginners.",
          cheers: 4, cheered: false, fulfilled: false, createdAt: 2001
        },
        {
          id: "help-reading", alias: "Sunroom Star", intent: "Offering", type: "Time", category: "Learning",
          title: "Patient accountability buddy for quiet study hours",
          details: "We can set a 45-minute goal and check back in once done. Calm, zero-pressure encouragement.",
          cheers: 7, cheered: false, fulfilled: false, createdAt: 2002
        },
        {
          id: "help-feedback", alias: "Amber Drift", intent: "Looking for", type: "Skill", category: "Creative",
          title: "Looking for honest eyes on a short poem",
          details: "Would love gentle thoughts on rhythm and imagery from someone who enjoys quiet nature writing.",
          cheers: 2, cheered: false, fulfilled: false, createdAt: 2003
        }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return makeStarterState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Number.isFinite(parsed.balance) || !Array.isArray(parsed.wishes) || !Array.isArray(parsed.helpPosts)) {
        return makeStarterState();
      }
      return {
        balance: Math.max(0, Math.floor(parsed.balance)),
        wishes: parsed.wishes.map(w => ({
          ...w,
          id: String(w.id || `wish-recovered-${Math.random().toString(36).slice(2, 8)}`),
          alias: String(w.alias || "Unknown Star").slice(0, 24),
          category: CATEGORIES.includes(w.category) ? w.category : "Other",
          title: String(w.title || "Untitled dream").slice(0, 70),
          story: String(w.story || "").slice(0, 500),
          target: Number.isFinite(w.target) ? Math.max(1, Math.min(10000, Math.floor(w.target))) : 50,
          stars: Number.isFinite(w.stars) ? Math.max(0, Math.floor(w.stars)) : 0,
          helpNeeded: String(w.helpNeeded || "").slice(0, 100),
          hue: HUES[w.hue] ? w.hue : "gold",
          whispers: Array.isArray(w.whispers)
            ? w.whispers
              .filter(item => item && typeof item === "object")
              .map(item => ({
                from: String(item.from || "Anonymous Star").slice(0, 24),
                text: String(item.text || "").slice(0, 110)
              }))
            : [],
          createdAt: Number.isFinite(w.createdAt) ? w.createdAt : 0
        })),
        helpPosts: parsed.helpPosts.map(p => ({
          ...p,
          id: String(p.id || `help-recovered-${Math.random().toString(36).slice(2, 8)}`),
          alias: String(p.alias || "Unknown Star").slice(0, 24),
          intent: p.intent === "Looking for" ? "Looking for" : "Offering",
          type: HELP_TYPES.includes(p.type) ? p.type : "Skill",
          category: CATEGORIES.includes(p.category) ? p.category : "Other",
          title: String(p.title || "Untitled kindness post").slice(0, 60),
          details: String(p.details || "").slice(0, 240),
          cheers: Number.isFinite(p.cheers) ? Math.max(0, Math.floor(p.cheers)) : 0,
          cheered: Boolean(p.cheered),
          fulfilled: Boolean(p.fulfilled),
          createdAt: Number.isFinite(p.createdAt) ? p.createdAt : 0
        }))
      };
    } catch {
      return makeStarterState();
    }
  }

  let state = loadState();
  let skyCategory = "all";
  let hoveredCategory = null;
  let skySearch = "";
  let skySort = "newest";
  let intentFilter = "all";
  let activeWishId = null;
  let hoveredWishId = null;
  let selectedConstellationIndex = 0;
  let previousFocus = null;
  let toastTimer = null;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      $("#wallet-status").textContent = "Browser storage is restricted; changes apply to this session.";
    }
  }

  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
  }

  function escapeHtml(val) {
    return String(val).replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[ch]);
  }

  function pct(wish) {
    return Math.min(100, Math.round((wish.stars / wish.target) * 100));
  }

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
  }

  // CHOREOGRAPHED CLICK-SCROLL WITH COMET BEAM & ARRIVAL REVEAL
  let scrollRaf = null;
  function smoothScrollTo(target, hash) {
    if (!target) return;
    if (scrollRaf !== null) cancelAnimationFrame(scrollRaf);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 84;
    const startY = window.scrollY;
    const endY = Math.max(0, target.getBoundingClientRect().top + startY - offset);

    if (hash && window.location.hash !== hash) history.pushState(null, "", hash);

    if (reduced) {
      window.scrollTo(0, endY);
      return;
    }

    const beam = $("#scroll-beam");
    beam.classList.add("is-active");

    const startTime = performance.now();
    const duration = Math.min(1050, Math.max(520, Math.abs(endY - startY) * 0.45));

    const step = now => {
      const t = Math.min(1, (now - startTime) / duration);
      // Quintic ease-out for silky deceleration
      const eased = 1 - Math.pow(1 - t, 5);
      window.scrollTo(0, startY + (endY - startY) * eased);
      beam.style.transform = `scaleX(${Math.max(0.06, eased)})`;

      if (t < 1) {
        scrollRaf = requestAnimationFrame(step);
      } else {
        scrollRaf = null;
        beam.classList.remove("is-active");
        setTimeout(() => { beam.style.transform = "scaleX(0)"; }, 260);
        triggerArrivalReveal(target);
      }
    };

    scrollRaf = requestAnimationFrame(step);
  }

  function triggerArrivalReveal(section) {
    section.classList.remove("section-warp-in");
    void section.offsetWidth;
    section.classList.add("section-warp-in");

    const cards = $$(".dream-card, .help-card, .glass-card", section);
    cards.forEach((card, idx) => {
      card.style.setProperty("--stagger", `${Math.min(idx * 65, 360)}ms`);
      card.classList.remove("card-cascade-in");
      void card.offsetWidth;
      card.classList.add("card-cascade-in");
    });
  }

  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href^='#']");
    if (!link || link.classList.contains("skip-link")) return;
    const id = link.getAttribute("href").slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    smoothScrollTo(target, `#${id}`);
  });

  // WALLET POPOVER & BALANCE
  function renderWallet() {
    $("#header-balance").textContent = state.balance.toLocaleString();
    $("#wallet-balance").textContent = state.balance.toLocaleString();
  }

  $("#wallet-toggle").addEventListener("click", () => {
    const pop = $("#wallet-popover");
    const open = pop.hidden;
    pop.hidden = !open;
    $("#wallet-toggle").setAttribute("aria-expanded", String(open));
  });

  document.addEventListener("click", event => {
    const pop = $("#wallet-popover");
    if (!pop.hidden && !event.target.closest(".header-actions")) {
      pop.hidden = true;
      $("#wallet-toggle").setAttribute("aria-expanded", "false");
    }
  });

  $$("[data-add-stars]").forEach(btn => {
    btn.addEventListener("click", () => {
      const add = Number(btn.dataset.addStars);
      state.balance += add;
      saveState();
      renderWallet();
      const msg = `Added ${add} ★ to your encouragement pocket.`;
      $("#wallet-status").textContent = msg;
      showToast(msg);
    });
  });

  $("#reset-button").addEventListener("click", () => { $("#reset-confirm").hidden = false; });
  $("#reset-confirm-no").addEventListener("click", () => { $("#reset-confirm").hidden = true; });
  $("#reset-confirm-yes").addEventListener("click", () => {
    state = makeStarterState();
    saveState();
    renderAll();
    $("#reset-confirm").hidden = true;
    $("#wallet-status").textContent = "Observatory reset to starter sky.";
    showToast("Observatory reset to starter sky.");
  });

  // FILTERED & SORTED DREAMS
  function getFilteredWishes() {
    const q = skySearch.trim().toLowerCase();
    const list = state.wishes.filter(w => {
      const catOk = skyCategory === "all" || w.category === skyCategory;
      const title = String(w.title || "").toLowerCase();
      const alias = String(w.alias || "").toLowerCase();
      const story = String(w.story || "").toLowerCase();
      const qOk = !q || title.includes(q) || alias.includes(q) || story.includes(q);
      return catOk && qOk;
    });
    if (skySort === "lit") {
      return list.sort((a, b) => pct(b) - pct(a));
    }
    if (skySort === "closest") {
      return list.sort((a, b) => (a.target - a.stars) - (b.target - b.stars));
    }
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }

  function renderTelemetry() {
    $("#stat-dreams").textContent = state.wishes.length.toLocaleString();
    const totalStars = state.wishes.reduce((sum, w) => sum + w.stars, 0);
    $("#stat-stars").textContent = `${totalStars.toLocaleString()} ★`;
    $("#stat-kindness").textContent = state.helpPosts.filter(p => !p.fulfilled).length.toLocaleString();
  }

  function renderWishes() {
    const wishes = getFilteredWishes();
    const grid = $("#wish-list");

    if (!wishes.length) {
      grid.innerHTML = `<p class="sky-empty">No constellations match this sector or search. Clear filters or launch a new dream below.</p>`;
      return;
    }

    grid.innerHTML = wishes.map(w => {
      const hue = HUES[w.hue] || HUES.gold;
      const complete = w.stars >= w.target;
      const canQuickGive = !complete && state.balance >= 1;
      return `
        <article class="dream-card" style="--card-accent: ${hue.hex}">
          <div>
            <div class="dream-card-head">
              <span class="dream-cat">${escapeHtml(w.category)}</span>
              <span class="dream-whisper-count">${w.whispers.length} ${w.whispers.length === 1 ? "whisper" : "whispers"}</span>
            </div>
            <button class="dream-open-btn" type="button" data-open-wish="${escapeHtml(w.id)}">
              <h3>${escapeHtml(w.title)}</h3>
            </button>
            <p class="dream-excerpt">${escapeHtml(w.story)}</p>
          </div>

          <div>
            <div class="dream-progress-row">
              <span>${w.stars.toLocaleString()} / ${w.target.toLocaleString()} ★</span>
              <span>${pct(w)}%</span>
            </div>
            <div class="meter-track"><span style="width:${pct(w)}%"></span></div>
            <div class="dream-card-footer">
              <span class="dream-alias">by ${escapeHtml(w.alias)}</span>
              <button class="quick-star-btn" type="button" data-quick-star="${escapeHtml(w.id)}" ${canQuickGive ? "" : "disabled"}>
                ${complete ? "Lit ✦" : "+1 ★"}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  // INTERACTIVE DEEP-SPACE STAR MAP CANVAS
  const canvas = $("#sky-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  let constellationNodes = [];
  let shootingStars = [];
  let bursts = [];
  let bgStars = Array.from({ length: 110 }, (_, i) => ({
    x: hashSeed(`bx-${i}`),
    y: hashSeed(`by-${i}`),
    r: 0.6 + hashSeed(`br-${i}`) * 1.4,
    phase: hashSeed(`bp-${i}`) * Math.PI * 2,
    speed: 0.015 + hashSeed(`bs-${i}`) * 0.025
  }));

  function spawnShootingStar() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    shootingStars.push({
      x: rect.width * (0.15 + Math.random() * 0.65),
      y: rect.height * (0.08 + Math.random() * 0.28),
      vx: 7 + Math.random() * 4,
      vy: 3.2 + Math.random() * 2,
      life: 1
    });
  }

  function spawnStarBurst(x, y, colorHex) {
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
      const speed = 1.4 + Math.random() * 2.8;
      bursts.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color: colorHex
      });
    }
  }

  $("#shooting-star-btn").addEventListener("click", () => {
    spawnShootingStar();
    showToast("A shooting star crossed the observatory ☄");
  });

  function computeConstellations(width, height) {
    const wishes = getFilteredWishes();
    const cols = Math.max(1, Math.min(wishes.length || 1, Math.floor(width / 205)));
    const rows = Math.max(1, Math.ceil(wishes.length / cols));

    constellationNodes = wishes.map((w, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cellW = width / cols;
      const cellH = (height - 54) / rows;

      const jitterX = (hashSeed(`${w.id}-jx`) - 0.5) * cellW * 0.42;
      const jitterY = (hashSeed(`${w.id}-jy`) - 0.5) * cellH * 0.36;
      const cx = cellW * (col + 0.5) + jitterX;
      const cy = 26 + cellH * (row + 0.5) + jitterY;

      const pts = Array.from({ length: 5 }, (_, p) => {
        const ang = (Math.PI * 2 * p) / 5 + hashSeed(`${w.id}-a-${p}`) * 0.9;
        const rad = 14 + hashSeed(`${w.id}-r-${p}`) * 18;
        return { x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad };
      });

      return { wish: w, cx, cy, pts };
    });
  }

  let animTime = 0;
  function renderSkyLoop() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width && rect.height) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      animTime += 1;

      // Twinkling background field
      bgStars.forEach(s => {
        const alpha = 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(animTime * s.speed + s.phase));
        ctx.fillStyle = `rgba(220, 234, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      computeConstellations(w, h);

      // Category Filaments (connect constellations in active or hovered category)
      const activeFilamentCat = hoveredCategory || (skyCategory !== "all" ? skyCategory : null);
      if (activeFilamentCat) {
        const matching = constellationNodes.filter(n => n.wish.category === activeFilamentCat);
        if (matching.length > 1) {
          ctx.save();
          ctx.setLineDash([4, 6]);
          ctx.strokeStyle = "rgba(244, 196, 108, 0.28)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          matching.forEach((node, idx) => {
            if (idx === 0) ctx.moveTo(node.cx, node.cy);
            else ctx.lineTo(node.cx, node.cy);
          });
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw each constellation
      constellationNodes.forEach(node => {
        const { wish, cx, cy, pts } = node;
        const hue = HUES[wish.hue] || HUES.gold;
        const progress = pct(wish) / 100;
        const isHovered = wish.id === hoveredWishId;
        const litStars = Math.max(1, Math.ceil(progress * pts.length));

        if (isHovered) {
          const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 54);
          halo.addColorStop(0, hue.soft);
          halo.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(cx, cy, 54, 0, Math.PI * 2);
          ctx.fill();
        }

        // Constellation lines
        ctx.lineWidth = isHovered ? 1.7 : 1.1;
        for (let i = 1; i < pts.length; i++) {
          ctx.beginPath();
          ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
          ctx.lineTo(pts[i].x, pts[i].y);
          ctx.strokeStyle = i < litStars ? hue.glow : "rgba(186, 206, 255, 0.18)";
          ctx.stroke();
        }

        // Star nodes
        pts.forEach((pt, idx) => {
          const lit = idx < litStars;
          ctx.beginPath();
          ctx.fillStyle = lit ? hue.hex : "rgba(186, 206, 255, 0.3)";
          ctx.shadowColor = lit ? hue.glow : "transparent";
          ctx.shadowBlur = lit ? (isHovered ? 16 : 10) : 0;
          ctx.arc(pt.x, pt.y, idx === 0 ? 4 : 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        });

        // Label
        ctx.font = `${isHovered ? "600 " : "500 "}12px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = isHovered ? "#ffffff" : "rgba(226, 235, 255, 0.82)";
        ctx.textAlign = "center";
        const label = wish.title.length > 22 ? `${wish.title.slice(0, 20)}…` : wish.title;
        ctx.fillText(label, cx, cy + 38);
      });

      // Shooting stars
      shootingStars = shootingStars.filter(s => s.life > 0);
      shootingStars.forEach(s => {
        ctx.save();
        const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 14, s.y - s.vy * 14);
        grad.addColorStop(0, `rgba(255, 238, 184, ${s.life})`);
        grad.addColorStop(1, "rgba(255, 238, 184, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 14, s.y - s.vy * 14);
        ctx.stroke();
        ctx.restore();
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.022;
      });

      // Starburst particles
      bursts = bursts.filter(b => b.life > 0);
      bursts.forEach(b => {
        ctx.fillStyle = b.color;
        ctx.globalAlpha = Math.max(0, b.life);
        ctx.beginPath();
        ctx.arc(b.x, b.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        b.x += b.vx;
        b.y += b.vy;
        b.life -= 0.03;
      });
    }
    requestAnimationFrame(renderSkyLoop);
  }

  function updateHoverHud(node) {
    const hud = $("#hover-hud");
    if (!node) {
      hud.hidden = true;
      return;
    }
    $("#hud-cat").textContent = `${node.wish.category} · ${pct(node.wish)}% Lit`;
    $("#hud-title").textContent = node.wish.title;
    $("#hud-meta").textContent = `${node.wish.stars} / ${node.wish.target} ★ · by ${node.wish.alias}`;
    hud.hidden = false;
  }

  if (canvas) {
    canvas.addEventListener("mousemove", event => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const hit = constellationNodes.find(n => Math.hypot(n.cx - x, n.cy - y) < 42);
      hoveredWishId = hit ? hit.wish.id : null;
      canvas.style.cursor = hit ? "pointer" : "default";
      updateHoverHud(hit);
    });

    canvas.addEventListener("mouseleave", () => {
      hoveredWishId = null;
      updateHoverHud(null);
    });

    canvas.addEventListener("click", event => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const hit = constellationNodes.find(n => Math.hypot(n.cx - x, n.cy - y) < 42);
      if (hit) openWishModal(hit.wish.id, canvas);
    });

    canvas.addEventListener("keydown", event => {
      if (!constellationNodes.length) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        selectedConstellationIndex = (selectedConstellationIndex + 1) % constellationNodes.length;
        const node = constellationNodes[selectedConstellationIndex];
        hoveredWishId = node.wish.id;
        updateHoverHud(node);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        selectedConstellationIndex = (selectedConstellationIndex - 1 + constellationNodes.length) % constellationNodes.length;
        const node = constellationNodes[selectedConstellationIndex];
        hoveredWishId = node.wish.id;
        updateHoverHud(node);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        const node = constellationNodes[selectedConstellationIndex] || constellationNodes[0];
        if (node) openWishModal(node.wish.id, canvas);
      }
    });
  }

  // CATEGORY PILL FILTERS & FILAMENT HOVER
  $$("[data-sky-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
      skyCategory = btn.dataset.skyFilter;
      $$("[data-sky-filter]").forEach(p => p.classList.toggle("is-active", p === btn));
      renderWishes();
    });
    btn.addEventListener("mouseenter", () => {
      hoveredCategory = btn.dataset.skyFilter === "all" ? null : btn.dataset.skyFilter;
    });
    btn.addEventListener("mouseleave", () => {
      hoveredCategory = null;
    });
  });

  $("#sky-search").addEventListener("input", e => {
    skySearch = e.target.value;
    renderWishes();
  });

  $("#sky-sort").addEventListener("change", e => {
    skySort = e.target.value;
    renderWishes();
  });

  // DIRECT CARD ACTIONS (+1 STAR & OPEN MODAL)
  $("#wish-list").addEventListener("click", event => {
    const quickBtn = event.target.closest("[data-quick-star]");
    if (quickBtn) {
      grantStars(quickBtn.dataset.quickStar, 1, "");
      return;
    }
    const openBtn = event.target.closest("[data-open-wish]");
    if (openBtn) {
      openWishModal(openBtn.dataset.openWish, openBtn);
    }
  });

  // WISH MODAL & GIFTING
  function grantStars(wishId, amount, whisperText) {
    const wish = state.wishes.find(w => w.id === wishId);
    if (!wish) return;
    const remaining = Math.max(0, wish.target - wish.stars);
    const actual = Math.min(amount, state.balance, remaining);
    if (actual <= 0) return;

    state.balance -= actual;
    wish.stars += actual;
    const cleanWhisper = String(whisperText || "").trim().slice(0, 110);
    if (cleanWhisper) {
      wish.whispers.unshift({ from: randomAlias(), text: cleanWhisper });
    }

    const node = constellationNodes.find(n => n.wish.id === wish.id);
    if (node) {
      const hue = HUES[wish.hue] || HUES.gold;
      spawnStarBurst(node.cx, node.cy, hue.hex);
    }

    saveState();
    renderAll();
    if (activeWishId === wish.id) openWishModal(wish.id, previousFocus);
    showToast(`Sent ${actual} ★ to "${wish.title}" ✦`);
  }

  function openWishModal(id, trigger) {
    const wish = state.wishes.find(w => w.id === id);
    if (!wish) return;
    activeWishId = id;
    previousFocus = trigger || document.activeElement;
    document.body.classList.add("modal-open");

    const hue = HUES[wish.hue] || HUES.gold;
    $("#modal-category").textContent = wish.category;
    $("#modal-category").style.color = hue.hex;
    $("#modal-alias").textContent = `Shared anonymously by ${wish.alias}`;
    $("#modal-title").textContent = wish.title;
    $("#modal-story").textContent = wish.story;
    $("#modal-progress-label").textContent = `${wish.stars.toLocaleString()} / ${wish.target.toLocaleString()} ★ (${pct(wish)}%)`;
    $("#modal-progress-bar").style.width = `${pct(wish)}%`;
    $("#modal-progress-bar").style.background = hue.hex;

    const helpEl = $("#modal-help");
    helpEl.hidden = !wish.helpNeeded;
    helpEl.textContent = wish.helpNeeded ? `Zero-cost help needed: ${wish.helpNeeded}` : "";

    const remaining = Math.max(0, wish.target - wish.stars);
    const complete = remaining === 0;
    $("#give-prompt").textContent = complete
      ? "This constellation is fully illuminated! Thank you for the warmth."
      : "Send Stars to brighten this constellation:";

    $$("[data-give]").forEach(btn => {
      const amt = Number(btn.dataset.give);
      btn.disabled = complete || amt > state.balance || amt > remaining;
    });

    const completeBtn = $("#complete-goal-btn");
    if (!complete && remaining > 0 && remaining <= 15 && state.balance >= remaining) {
      completeBtn.hidden = false;
      completeBtn.textContent = `Light the rest (${remaining} ★)`;
    } else {
      completeBtn.hidden = true;
    }

    const whisperList = $("#modal-whispers");
    whisperList.innerHTML = wish.whispers.length
      ? wish.whispers.map(item => `<li><strong>${escapeHtml(item.from)}:</strong> ${escapeHtml(item.text)}</li>`).join("")
      : `<li>No whispers attached yet. Send a Star with an encouraging note above!</li>`;

    $("#wish-modal").hidden = false;
    $("#modal-close").focus();
  }

  function closeWishModal() {
    const modal = $("#wish-modal");
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    activeWishId = null;
    if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
  }

  $("#modal-close").addEventListener("click", closeWishModal);
  $("#wish-modal").addEventListener("click", e => {
    if (e.target === $("#wish-modal")) closeWishModal();
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !$("#wish-modal").hidden) closeWishModal();
  });

  $$("[data-whisper]").forEach(chip => {
    chip.addEventListener("click", () => {
      $("#whisper-input").value = chip.dataset.whisper;
      $("#whisper-input").focus();
    });
  });

  $$("[data-give]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!activeWishId) return;
      const whisper = $("#whisper-input").value;
      $("#whisper-input").value = "";
      grantStars(activeWishId, Number(btn.dataset.give), whisper);
    });
  });

  $("#complete-goal-btn").addEventListener("click", () => {
    const wish = state.wishes.find(w => w.id === activeWishId);
    if (!wish) return;
    const rem = Math.max(0, wish.target - wish.stars);
    const whisper = $("#whisper-input").value;
    $("#whisper-input").value = "";
    grantStars(wish.id, rem, whisper);
  });

  // PNG KEEPSAKE STAR CARD EXPORT
  $("#export-card-btn").addEventListener("click", () => {
    const wish = state.wishes.find(w => w.id === activeWishId);
    if (!wish) return;
    const hue = HUES[wish.hue] || HUES.gold;
    const off = document.createElement("canvas");
    off.width = 900;
    off.height = 500;
    const c = off.getContext("2d");

    const bg = c.createLinearGradient(0, 0, 900, 500);
    bg.addColorStop(0, "#060b1d");
    bg.addColorStop(1, "#111e44");
    c.fillStyle = bg;
    c.fillRect(0, 0, 900, 500);

    c.strokeStyle = hue.hex;
    c.lineWidth = 2;
    c.strokeRect(24, 24, 852, 452);

    c.fillStyle = hue.hex;
    c.font = "700 16px sans-serif";
    c.fillText(`WISHLAMP OBSERVATORY  ·  ${wish.category.toUpperCase()}`, 56, 74);

    c.fillStyle = "#f4f7ff";
    c.font = "600 38px Georgia, serif";
    c.fillText(wish.title.slice(0, 40), 56, 134);

    c.fillStyle = "rgba(220, 230, 255, 0.78)";
    c.font = "20px sans-serif";
    const words = wish.story.split(" ");
    let line = "";
    let y = 186;
    words.forEach(word => {
      const test = `${line}${word} `;
      if (c.measureText(test).width > 760 && line) {
        c.fillText(line.trim(), 56, y);
        line = `${word} `;
        y += 30;
      } else {
        line = test;
      }
    });
    if (line && y < 340) c.fillText(line.trim(), 56, y);

    c.fillStyle = hue.hex;
    c.font = "700 22px sans-serif";
    c.fillText(`${wish.stars} / ${wish.target} ★ (${pct(wish)}% Illuminated)`, 56, 405);

    c.fillStyle = "rgba(200, 214, 245, 0.65)";
    c.font = "16px sans-serif";
    c.fillText(`Shared anonymously by ${wish.alias}`, 56, 438);

    const link = document.createElement("a");
    link.download = `${wish.id}-star-card.png`;
    link.href = off.toDataURL("image/png");
    link.click();
    showToast("Star Card PNG downloaded ✦");
  });

  // LAUNCH DREAM FORM & ALIAS SHUFFLER
  let currentGeneratedAlias = randomAlias();
  $("#alias-preview").textContent = currentGeneratedAlias;

  $("#roll-alias-btn").addEventListener("click", () => {
    currentGeneratedAlias = randomAlias();
    $("#alias-preview").textContent = currentGeneratedAlias;
  });

  const counters = [
    ["#wish-form [name='title']", "#wish-title-count", 70],
    ["#wish-form [name='story']", "#wish-story-count", 500],
    ["#help-form [name='title']", "#help-title-count", 60],
    ["#help-form [name='details']", "#help-details-count", 240]
  ];
  counters.forEach(([inSel, outSel, max]) => {
    const input = $(inSel);
    const out = $(outSel);
    if (input && out) {
      input.addEventListener("input", () => {
        out.textContent = `${input.value.length} / ${max}`;
      });
    }
  });

  $("#wish-form").addEventListener("submit", event => {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const title = String(fd.get("title") || "").trim().slice(0, 70);
    const story = String(fd.get("story") || "").trim().slice(0, 500);
    const category = String(fd.get("category") || "Learning");
    const target = Number(fd.get("target"));
    const hue = String(fd.get("hue") || "gold");
    const alias = String(fd.get("alias") || "").trim().slice(0, 24) || currentGeneratedAlias;
    const helpNeeded = String(fd.get("helpNeeded") || "").trim().slice(0, 100);

    if (!title || !story || !CATEGORIES.includes(category) || !Number.isInteger(target) || target < 1 || target > 10000) {
      $("#wish-feedback").textContent = "Please fill in a title, story, and a Star goal between 1 and 10,000.";
      return;
    }

    const newWish = {
      id: `wish-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      alias, category,
      hue: HUES[hue] ? hue : "gold",
      title, story, target, stars: 0, helpNeeded,
      whispers: [],
      createdAt: Date.now()
    };

    state.wishes.unshift(newWish);
    saveState();
    event.currentTarget.reset();
    $("#wish-title-count").textContent = "0 / 70";
    $("#wish-story-count").textContent = "0 / 500";
    currentGeneratedAlias = randomAlias();
    $("#alias-preview").textContent = currentGeneratedAlias;
    $("#wish-feedback").textContent = "Your constellation is live in the observatory!";

    renderAll();
    smoothScrollTo($("#observatory"), "#observatory");
    spawnShootingStar();
    showToast("New constellation ignited in the sky ✦");
  });

  // KINDNESS EXCHANGE
  function renderHelp() {
    const cat = $("#help-category-filter").value;
    const type = $("#help-type-filter").value;
    const posts = state.helpPosts
      .filter(p => (intentFilter === "all" || p.intent === intentFilter) && (cat === "all" || p.category === cat) && (type === "all" || p.type === type))
      .sort((a, b) => Number(a.fulfilled) - Number(b.fulfilled) || b.createdAt - a.createdAt);

    const list = $("#help-list");
    $("#help-empty").hidden = posts.length > 0;
    list.innerHTML = posts.map(p => `
      <article class="help-card ${p.fulfilled ? "is-fulfilled" : ""}">
        <div class="help-top">
          <div class="badge-group">
            <span class="badge">${escapeHtml(p.intent)}</span>
            <span class="badge badge-soft">${escapeHtml(p.type)}</span>
            <span class="badge badge-soft">${escapeHtml(p.category)}</span>
          </div>
          <span class="help-alias">${p.fulfilled ? "Fulfilled ✓" : "Zero-cost"}</span>
        </div>
        <h3>${escapeHtml(p.title)}</h3>
        <p>${escapeHtml(p.details)}</p>
        <div class="help-foot">
          <span class="help-alias">by ${escapeHtml(p.alias)}</span>
          <div class="help-actions">
            <button class="chip-btn ${p.cheered ? "is-active" : ""}" type="button" data-cheer-post="${escapeHtml(p.id)}">
              ♡ Warmth (${p.cheers})
            </button>
            <button class="chip-btn ${p.fulfilled ? "is-active" : ""}" type="button" data-fulfill-post="${escapeHtml(p.id)}">
              ${p.fulfilled ? "Reopen" : "Mark fulfilled"}
            </button>
          </div>
        </div>
      </article>
    `).join("");
  }

  $$("[data-intent-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
      intentFilter = btn.dataset.intentFilter;
      $$("[data-intent-filter]").forEach(t => t.classList.toggle("is-active", t === btn));
      renderHelp();
    });
  });

  $("#help-category-filter").addEventListener("change", renderHelp);
  $("#help-type-filter").addEventListener("change", renderHelp);

  $("#help-list").addEventListener("click", event => {
    const cheerBtn = event.target.closest("[data-cheer-post]");
    if (cheerBtn) {
      const post = state.helpPosts.find(p => p.id === cheerBtn.dataset.cheerPost);
      if (post) {
        post.cheered = !post.cheered;
        post.cheers += post.cheered ? 1 : -1;
        saveState();
        renderHelp();
      }
      return;
    }
    const fulfillBtn = event.target.closest("[data-fulfill-post]");
    if (fulfillBtn) {
      const post = state.helpPosts.find(p => p.id === fulfillBtn.dataset.fulfillPost);
      if (post) {
        post.fulfilled = !post.fulfilled;
        saveState();
        renderTelemetry();
        renderHelp();
      }
    }
  });

  $("#help-form").addEventListener("submit", event => {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const intent = String(fd.get("intent") || "Offering");
    const type = String(fd.get("type") || "Skill");
    const category = String(fd.get("category") || "Learning");
    const title = String(fd.get("title") || "").trim().slice(0, 60);
    const details = String(fd.get("details") || "").trim().slice(0, 240);

    if (!title || !details || !HELP_TYPES.includes(type) || !CATEGORIES.includes(category)) {
      $("#help-feedback").textContent = "Please add a headline and details for your kindness post.";
      return;
    }

    state.helpPosts.unshift({
      id: `help-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      alias: randomAlias(),
      intent, type, category, title, details,
      cheers: 0, cheered: false, fulfilled: false,
      createdAt: Date.now()
    });

    saveState();
    event.currentTarget.reset();
    $("#help-title-count").textContent = "0 / 60";
    $("#help-details-count").textContent = "0 / 240";
    $("#help-feedback").textContent = "Added to the Kindness Exchange.";
    renderTelemetry();
    renderHelp();
    showToast("Kindness post published ♡");
  });

  function renderAll() {
    renderWallet();
    renderTelemetry();
    renderWishes();
    renderHelp();
  }

  renderAll();
  requestAnimationFrame(renderSkyLoop);
})();