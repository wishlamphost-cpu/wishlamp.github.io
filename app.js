// WISHLAMP V1: local-only demo logic. Storage and rendering stay decoupled so
// these functions can later connect to a live backend.
(() => {
  "use strict";

  const STORAGE_KEY = "wishlamp-demo-v1";
  const STARTING_BALANCE = 100;
  const categories = ["Learning", "Creative", "Wellbeing", "Community", "Everyday", "Other"];
  const helpTypes = ["Skill", "Time", "Item"];

  function makeStarterState() {
    return {
      balance: STARTING_BALANCE,
      wishes: [
        {
          id: "wish-sewing", alias: "Mossy Comet", category: "Learning",
          title: "Learn to mend and make", story: "I'd love to learn basic sewing so I can repair well-loved clothes and make a few simple things of my own. A little encouragement would help me get started.",
          target: 60, stars: 24, helpNeeded: "A beginner-friendly pattern recommendation", createdAt: 1
        },
        {
          id: "wish-garden", alias: "Quiet Fern", category: "Community",
          title: "A small shared garden", story: "I'm dreaming of helping our neighbors turn an unused corner into a welcoming patch of green. I hope to gather ideas and grow something together.",
          target: 80, stars: 47, helpNeeded: "Ideas for easy-to-grow plants", createdAt: 2
        },
        {
          id: "wish-music", alias: "Bluebird Atlas", category: "Creative",
          title: "Finish my first little song", story: "I've been learning music in the evenings and would love to finish one song just for the joy of it. Every small bit of encouragement helps me keep going.",
          target: 50, stars: 12, helpNeeded: "", createdAt: 3
        }
      ],
      helpPosts: [
        { id: "help-repair", alias: "Kindly Finch", intent: "Offering", type: "Skill", category: "Everyday", title: "Happy to share basic clothing repair tips", details: "I can explain a few simple stitches and show how I patch a small tear. Beginner questions are very welcome.", createdAt: 1 },
        { id: "help-reading", alias: "Sunroom Star", intent: "Offering", type: "Time", category: "Learning", title: "A patient reading practice buddy", details: "I have a little time to read together or listen while someone practises. A calm, no-pressure session.", createdAt: 2 }
      ]
    };
  }

  function isValidWish(wish) {
    return wish && typeof wish.id === "string" && typeof wish.title === "string"
      && typeof wish.story === "string" && Number.isFinite(wish.target)
      && Number.isFinite(wish.stars) && wish.target > 0;
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return makeStarterState();
      const data = JSON.parse(saved);
      if (!data || !Number.isFinite(data.balance) || data.balance < 0
        || !Array.isArray(data.wishes) || !Array.isArray(data.helpPosts)) {
        throw new Error("Saved demo data has an unexpected shape.");
      }
      const wishes = data.wishes.filter(isValidWish);
      const helpPosts = data.helpPosts.filter(post => post && typeof post.id === "string"
        && typeof post.title === "string" && typeof post.details === "string");
      return { balance: Math.floor(data.balance), wishes, helpPosts };
    } catch (error) {
      console.warn("WISHLAMP could not load saved demo data. Starting a fresh demo.", error);
      return makeStarterState();
    }
  }

  let state = loadState();
  let activeWishId = null;
  let hoveredWishId = null;
  let previousFocus = null;
  let toastTimer = null;
  let activeSkyFilter = "all";
  let balanceCountTimer = null;
  let displayedBalance = state.balance;

  const $ = (selector, root = document) => root.querySelector(selector);
  const canvas = $("#sky-canvas");
  const canvasContext = canvas ? canvas.getContext("2d") : null;
  let canvasPoints = [];

  function showToast(message) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
  }

  let scrollFrame = null;
  function scrollToSection(target, hash) {
    if (scrollFrame !== null) cancelAnimationFrame(scrollFrame);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const topPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const start = window.scrollY;
    const end = Math.max(0, target.getBoundingClientRect().top + start - topPadding);

    if (hash && window.location.hash !== hash) history.pushState(null, "", hash);
    if (reducedMotion) {
      window.scrollTo(0, end);
      return;
    }

    const startTime = performance.now();
    const duration = Math.min(1100, Math.max(550, Math.abs(end - start) * 0.45));
    const animate = now => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      window.scrollTo(0, start + (end - start) * eased);
      if (progress < 1) {
        scrollFrame = requestAnimationFrame(animate);
      } else {
        scrollFrame = null;
      }
    };
    scrollFrame = requestAnimationFrame(animate);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("WISHLAMP could not save demo data to this browser.", error);
      $("#wallet-status").textContent = "Your browser couldn't save this change. Check its local storage settings.";
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function safeText(value, maxLength) {
    return String(value || "").trim().slice(0, maxLength);
  }

  function percent(wish) {
    return Math.min(100, Math.round((wish.stars / wish.target) * 100));
  }

  function renderWallet() {
    if (balanceCountTimer !== null) {
      clearInterval(balanceCountTimer);
      balanceCountTimer = null;
    }
    displayedBalance = state.balance;
    [$("#wallet-balance"), $("#header-balance")].forEach(element => {
      element.classList.remove("balance-counting");
      element.textContent = displayedBalance.toLocaleString();
    });
  }

  function animateWalletBalance(target) {
    if (balanceCountTimer !== null) {
      clearInterval(balanceCountTimer);
      balanceCountTimer = null;
    }
    const balanceElements = [$("#wallet-balance"), $("#header-balance")];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || target === displayedBalance) {
      displayedBalance = target;
      balanceElements.forEach(element => {
        element.classList.remove("balance-counting");
        element.textContent = target.toLocaleString();
      });
      return;
    }

    let current = displayedBalance;
    const step = Math.sign(target - current);
    balanceElements.forEach(element => element.classList.add("balance-counting"));
    balanceCountTimer = window.setInterval(() => {
      current += step;
      displayedBalance = current;
      balanceElements.forEach(element => {
        element.textContent = current.toLocaleString();
      });
      if (current === target) {
        clearInterval(balanceCountTimer);
        balanceCountTimer = null;
        balanceElements.forEach(element => element.classList.remove("balance-counting"));
      }
    }, 50);
  }

  function renderWishes() {
    const list = $("#wish-list");
    const wishes = [...state.wishes]
      .filter(wish => activeSkyFilter === "all" || wish.category === activeSkyFilter)
      .sort((a, b) => b.createdAt - a.createdAt);
    $("#wish-count").textContent = `${wishes.length} ${wishes.length === 1 ? "dream" : "dreams"} shining`;
    if (wishes.length === 0) {
      list.innerHTML = '<p class="sky-empty">The sky is waiting for its first dream. Be the first to add a little light.</p>';
    } else {
      list.innerHTML = wishes.map(wish => `
        <button class="wish-card" type="button" data-wish-id="${escapeHtml(wish.id)}" aria-label="Open dream: ${escapeHtml(wish.title)}">
          <span class="wish-card-top"><span class="wish-category">${escapeHtml(wish.category)}</span><span class="wish-card-spark" aria-hidden="true">✧</span></span>
          <h3>${escapeHtml(wish.title)}</h3>
          <p>Shared by ${escapeHtml(wish.alias)}</p>
          <span class="card-progress"><span>${wish.stars.toLocaleString()} of ${wish.target.toLocaleString()} ⭐</span><span>${percent(wish)}%</span></span>
          <span class="progress-track" aria-hidden="true"><span style="width:${percent(wish)}%"></span></span>
        </button>`).join("");
    }
    drawSky();
  }

  function renderHelp() {
    const category = $("#help-category-filter").value;
    const type = $("#help-type-filter").value;
    const posts = [...state.helpPosts]
      .filter(post => (category === "all" || post.category === category) && (type === "all" || post.type === type))
      .sort((a, b) => b.createdAt - a.createdAt);
    $("#help-list").innerHTML = posts.map(post => `
      <article class="help-card">
        <div class="help-card-top">
          <div class="help-badges"><span class="badge">${escapeHtml(post.intent)}</span><span class="badge badge-muted">${escapeHtml(post.type)}</span><span class="badge badge-muted">${escapeHtml(post.category)}</span></div>
          <span class="wish-card-spark" aria-label="Zero cost">♡</span>
        </div>
        <h3>${escapeHtml(post.title)}</h3>
        <p>${escapeHtml(post.details)}</p>
        <p class="help-alias">Shared anonymously by ${escapeHtml(post.alias)} · Zero-cost kindness</p>
      </article>`).join("");
    $("#help-empty").hidden = posts.length !== 0;
  }

  function render() {
    renderWallet();
    renderWishes();
    renderHelp();
  }

  function drawSky() {
    if (!canvas || !canvasContext) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    canvasContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    const width = rect.width;
    const height = rect.height;
    canvasContext.clearRect(0, 0, width, height);

    for (let i = 0; i < 64; i += 1) {
      const x = ((i * 97 + 31) % 997) / 997 * width;
      const y = ((i * 53 + 17) % 251) / 251 * height;
      canvasContext.beginPath();
      canvasContext.fillStyle = `rgba(232,240,255,${0.18 + (i % 4) * 0.12})`;
      canvasContext.arc(x, y, i % 8 === 0 ? 1.4 : 0.75, 0, Math.PI * 2);
      canvasContext.fill();
    }

    const wishes = [...state.wishes]
      .filter(wish => activeSkyFilter === "all" || wish.category === activeSkyFilter)
      .sort((a, b) => b.createdAt - a.createdAt);
    const columns = Math.min(wishes.length || 1, Math.max(1, Math.floor(width / 170)));
    const rows = Math.ceil(wishes.length / columns);

    canvasPoints = wishes.map((wish, index) => {
      const row = Math.floor(index / columns);
      const column = index % columns;
      const x = width * (column + 1) / (columns + 1);
      const y = rows === 1 ? height / 2 - 6 : 44 + row * (height - 88) / (rows - 1);
      const progress = percent(wish) / 100;
      const isHovered = wish.id === hoveredWishId;

      if (isHovered) {
        const halo = canvasContext.createRadialGradient(x, y, 2, x, y, 44);
        halo.addColorStop(0, "rgba(255, 231, 168, 0.25)");
        halo.addColorStop(1, "rgba(255, 231, 168, 0)");
        canvasContext.fillStyle = halo;
        canvasContext.beginPath();
        canvasContext.arc(x, y, 44, 0, Math.PI * 2);
        canvasContext.fill();
      }

      const nodes = [
        { x: x - 18, y: y + 9 }, { x: x - 4, y: y - 10 },
        { x: x + 12, y: y + 1 }, { x: x + 24, y: y - 16 }
      ];
      const litCount = Math.max(1, Math.ceil(progress * nodes.length));

      canvasContext.lineWidth = isHovered ? 1.5 : 1;
      nodes.forEach((node, nodeIndex) => {
        if (nodeIndex === 0) return;
        canvasContext.beginPath();
        canvasContext.moveTo(nodes[nodeIndex - 1].x, nodes[nodeIndex - 1].y);
        canvasContext.lineTo(node.x, node.y);
        canvasContext.strokeStyle = nodeIndex < litCount ? "rgba(242,200,107,0.72)" : "rgba(197,210,239,0.2)";
        canvasContext.stroke();
      });

      nodes.forEach((node, nodeIndex) => {
        const lit = nodeIndex < litCount;
        canvasContext.beginPath();
        canvasContext.fillStyle = lit ? "#ffe7a8" : "rgba(204,216,240,0.34)";
        canvasContext.shadowColor = lit ? "rgba(255,224,150,0.95)" : "transparent";
        canvasContext.shadowBlur = lit ? (isHovered ? 16 : 11) : 0;
        canvasContext.arc(node.x, node.y, nodeIndex === 1 ? 3.8 : 2.4, 0, Math.PI * 2);
        canvasContext.fill();
        canvasContext.shadowBlur = 0;
      });

      canvasContext.fillStyle = isHovered ? "#ffe7a8" : "rgba(232,238,252,0.85)";
      canvasContext.font = `${isHovered ? "600 " : ""}12px "Plus Jakarta Sans", sans-serif`;
      canvasContext.textAlign = "center";
      const label = wish.title.length > 23 ? `${wish.title.slice(0, 21)}…` : wish.title;
      canvasContext.fillText(label, x + 2, y + 36);

      return { id: wish.id, x, y };
    });
  }

  function openWish(id, trigger) {
    const wish = state.wishes.find(item => item.id === id);
    if (!wish) return;
    activeWishId = id;
    previousFocus = trigger || document.activeElement;
    $("#modal-category").textContent = wish.category;
    $("#modal-title").textContent = wish.title;
    $("#modal-alias").textContent = `Shared anonymously by ${wish.alias}`;
    $("#modal-story").textContent = wish.story;
    $("#modal-progress-label").textContent = `${wish.stars.toLocaleString()} / ${wish.target.toLocaleString()} ⭐ · ${percent(wish)}%`;
    $("#modal-progress-bar").style.width = `${percent(wish)}%`;
    const help = $("#modal-help");
    help.hidden = !wish.helpNeeded;
    help.textContent = wish.helpNeeded ? `Zero-cost help needed: ${wish.helpNeeded}` : "";
    $("#give-status").textContent = "";
    const complete = wish.stars >= wish.target;
    $("#give-prompt").textContent = complete
      ? "This dream has reached its Star goal. Thank you for the encouragement!"
      : "Send a little encouragement — choose Stars to give:";
    document.querySelectorAll("[data-give]").forEach(button => {
      button.disabled = complete || Number(button.dataset.give) > state.balance || Number(button.dataset.give) > wish.target - wish.stars;
    });
    const modal = $("#wish-modal");
    modal.hidden = false;
    $("#modal-close").focus();
    document.addEventListener("keydown", handleModalKeydown);
  }

  function closeWish() {
    const modal = $("#wish-modal");
    if (modal.hidden) return;
    modal.hidden = true;
    activeWishId = null;
    document.removeEventListener("keydown", handleModalKeydown);
    if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
  }

  function handleModalKeydown(event) {
    if (event.key === "Escape") {
      closeWish();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = [...$("#wish-modal").querySelectorAll("button:not(:disabled)")];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function giveStars(amount) {
    const wish = state.wishes.find(item => item.id === activeWishId);
    if (!wish || amount > state.balance || amount > wish.target - wish.stars) return;
    state.balance -= amount;
    wish.stars += amount;
    saveState();
    render();
    openWish(wish.id, previousFocus);
    const msg = `You sent ${amount} ${amount === 1 ? "Star" : "Stars"}. A little more light in the sky.`;
    $("#give-status").textContent = msg;
    showToast(msg);
  }

  const counterInputs = [
    ["#wish-form [name='title']", "wish-title-count", 70],
    ["#wish-form [name='story']", "wish-story-count", 500],
    ["#help-form [name='title']", "help-title-count", 60],
    ["#help-form [name='details']", "help-details-count", 240]
  ];
  counterInputs.forEach(([selector, countId, max]) => {
    const input = $(selector);
    const counter = $(`#${countId}`);
    if (!input || !counter) return;
    const updateCount = () => { counter.textContent = `${input.value.length} / ${max}`; };
    input.addEventListener("input", updateCount);
  });

  $("#wish-form").addEventListener("reset", () => {
    setTimeout(() => {
      $("#wish-title-count").textContent = "0 / 70";
      $("#wish-story-count").textContent = "0 / 500";
    });
  });

  $("#help-form").addEventListener("reset", () => {
    setTimeout(() => {
      $("#help-title-count").textContent = "0 / 60";
      $("#help-details-count").textContent = "0 / 240";
    });
  });

  document.querySelectorAll("[data-add-stars]").forEach(button => {
    button.addEventListener("click", () => {
      const amount = Number(button.dataset.addStars);
      state.balance += amount;
      saveState();
      animateWalletBalance(state.balance);
      const msg = `${amount} Stars added. Balance: ${state.balance} Stars.`;
      $("#wallet-status").textContent = msg;
      showToast(msg);
    });
  });

  $("#reset-button").addEventListener("click", () => {
    $("#reset-confirm").hidden = false;
  });

  $("#reset-confirm-no").addEventListener("click", () => {
    $("#reset-confirm").hidden = true;
  });

  $("#reset-confirm-yes").addEventListener("click", () => {
    state = makeStarterState();
    saveState();
    render();
    $("#reset-confirm").hidden = true;
    $("#wallet-status").textContent = "Demo reset to 100 Stars and starter wishes.";
    showToast("Demo reset to starter sky.");
  });

  $("#wish-form").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = safeText(data.get("title"), 70);
    const story = safeText(data.get("story"), 500);
    const target = Number(data.get("target"));
    const category = safeText(data.get("category"), 24);
    if (!title || !story || !Number.isInteger(target) || target < 1 || target > 10000 || !categories.includes(category)) {
      $("#wish-feedback").textContent = "Please check the title, story, category, and a Star goal between 1 and 10,000.";
      return;
    }
    const wish = {
      id: `wish-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      alias: safeText(data.get("alias"), 24) || `Quiet ${["Comet", "Fern", "Finch", "Star", "Moon"][Math.floor(Math.random() * 5)]}`,
      category, title, story, target, stars: 0,
      helpNeeded: safeText(data.get("helpNeeded"), 100),
      createdAt: Date.now()
    };
    state.wishes.push(wish);
    saveState();
    renderWishes();
    form.reset();
    form.elements.target.value = "50";
    $("#wish-feedback").textContent = "Your dream is in the sky. Thank you for sharing it.";
    showToast("Your dream is shining in the sky ✦");
    scrollToSection($("#sky"));
    openWish(wish.id, $("#wish-list .wish-card"));
  });

  $("#help-form").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = safeText(data.get("title"), 60);
    const details = safeText(data.get("details"), 240);
    const type = safeText(data.get("type"), 12);
    const category = safeText(data.get("category"), 24);
    const intent = safeText(data.get("intent"), 12);
    if (!title || !details || !helpTypes.includes(type) || !categories.includes(category)
      || !["Offering", "Looking for"].includes(intent)) {
      $("#help-feedback").textContent = "Please check the post details and choose a valid category and help type.";
      return;
    }
    state.helpPosts.push({
      id: `help-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      alias: `Kind ${["Finch", "Willow", "Cloud", "Sparrow"][Math.floor(Math.random() * 4)]}`,
      intent, type, category, title, details, createdAt: Date.now()
    });
    saveState();
    renderHelp();
    form.reset();
    $("#help-feedback").textContent = "Your zero-cost kindness post is on the board.";
    showToast("Kindness post added to the board ♡");
  });

  $("#wish-list").addEventListener("click", event => {
    const card = event.target.closest("[data-wish-id]");
    if (card) openWish(card.dataset.wishId, card);
  });

  if (canvas) {
    canvas.addEventListener("mousemove", event => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const point = canvasPoints.find(candidate => Math.hypot(candidate.x - x, candidate.y - y) < 38);
      const nextHover = point ? point.id : null;
      canvas.style.cursor = point ? "pointer" : "default";
      if (nextHover !== hoveredWishId) {
        hoveredWishId = nextHover;
        drawSky();
      }
    });

    canvas.addEventListener("mouseleave", () => {
      if (hoveredWishId !== null) {
        hoveredWishId = null;
        canvas.style.cursor = "default";
        drawSky();
      }
    });

    canvas.addEventListener("click", event => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const point = canvasPoints.find(candidate => Math.hypot(candidate.x - x, candidate.y - y) < 38);
      if (point) openWish(point.id, canvas);
    });

    canvas.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (canvasPoints.length) openWish(canvasPoints[0].id, canvas);
      }
    });

    canvas.setAttribute("tabindex", "0");
    canvas.setAttribute("aria-label", "Interactive night sky. Activate to explore the first dream, or use the dream cards below.");
  }

  $("#wish-modal").addEventListener("click", event => {
    if (event.target === $("#wish-modal")) closeWish();
  });
  $("#modal-close").addEventListener("click", closeWish);
  document.querySelectorAll("[data-give]").forEach(button => {
    button.addEventListener("click", () => giveStars(Number(button.dataset.give)));
  });
  $("#help-category-filter").addEventListener("change", renderHelp);
  $("#help-type-filter").addEventListener("change", renderHelp);
  document.querySelectorAll("[data-sky-filter]").forEach(button => {
    button.addEventListener("click", () => {
      activeSkyFilter = button.dataset.skyFilter;
      document.querySelectorAll("[data-sky-filter]").forEach(filter => {
        filter.classList.toggle("is-active", filter === button);
      });
      renderWishes();
    });
  });

  document.querySelectorAll(".door-card").forEach(link => {
    link.addEventListener("click", event => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();

      link.classList.remove("is-activated");
      void link.offsetWidth;
      link.classList.add("is-activated");

      scrollToSection(target, link.getAttribute("href"));

      window.setTimeout(() => {
        target.classList.remove("section-arriving");
        void target.offsetWidth;
        target.classList.add("section-arriving");
      }, reducedMotion ? 0 : 260);

      window.setTimeout(() => link.classList.remove("is-activated"), 550);
      window.setTimeout(() => target.classList.remove("section-arriving"), 820);
    });
  });

  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href^='#']");
    if (!link || link.classList.contains("skip-link") || link.classList.contains("door-card")) return;
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!target) return;
    event.preventDefault();
    scrollToSection(target, link.hash);
  });

  window.addEventListener("resize", drawSky);

  render();
})();