(() => {
  const reveals = document.querySelectorAll(".reveal");
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );
  reveals.forEach((el, i) => {
    el.style.transitionDelay = `${Math.min(i % 8, 5) * 50}ms`;
    io.observe(el);
  });

  document.querySelectorAll("[data-member-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".member-card");
      if (!card) return;
      const open = card.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "Cerrar historia" : "Ver historia completa";
    });
  });

  const topBtn = document.querySelector("[data-to-top]");
  if (topBtn) {
    const onScrollTop = () => {
      topBtn.classList.toggle("is-visible", window.scrollY > 500);
    };
    window.addEventListener("scroll", onScrollTop, { passive: true });
    onScrollTop();
    topBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }


  /* ===== Top navbar: Checkpoint-like hover + active spy ===== */
  const nav = document.querySelector("[data-rb-nav]");
  const navLinks = [...document.querySelectorAll("[data-nav-link]")];
  const burger = document.querySelector("[data-nav-burger]");
  const drawer = document.querySelector("[data-nav-drawer]");

  const dockLinks = [...document.querySelectorAll("[data-dock-link]")];

  const setNavActive = (href) => {
    navLinks.forEach((a) => {
      const on = a.getAttribute("href") === href;
      a.classList.toggle("is-active", on);
    });
    let used = false;
    dockLinks.forEach((a) => {
      const hit = a.getAttribute("href") === href && !used;
      if (a.getAttribute("href") === href) used = true;
      a.classList.toggle("is-active", hit);
    });
  };

  let lockHref = null;
  let lockUntil = 0;

  navLinks.forEach((a) => {
    a.addEventListener("click", () => {
      const href = a.getAttribute("href");
      setNavActive(href);
      lockHref = href;
      lockUntil = performance.now() + 900;
      if (nav && drawer && burger) {
        nav.classList.remove("is-open");
        drawer.hidden = true;
        burger.setAttribute("aria-expanded", "false");
      }
    });
  });

  if (burger && drawer && nav) {
    burger.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      drawer.hidden = !open;
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  const onNavScrollChrome = () => {
    if (!nav) return;
    nav.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  window.addEventListener("scroll", onNavScrollChrome, { passive: true });
  onNavScrollChrome();

  const spySections = [
    { id: "inicio", href: "#inicio" },
    { id: "identidad", href: "#identidad" },
    { id: "integrantes", href: "#integrantes" },
    { id: "jerarquia", href: "#jerarquia" },
    { id: "sede", href: "#sede" },
    { id: "actos", href: "#actos" },
    { id: "datos", href: "#actos" },
    { id: "objetivos", href: "#actos" },
  ]
    .map((s) => ({ ...s, el: document.getElementById(s.id) }))
    .filter((s) => s.el)
    .sort((a, b) => a.el.offsetTop - b.el.offsetTop);

  const syncNavFromScroll = () => {
    if (performance.now() < lockUntil && lockHref) {
      setNavActive(lockHref);
      return;
    }
    if (window.scrollY < 40) {
      setNavActive("#inicio");
      return;
    }
    const line = window.innerHeight * 0.28;
    let current = spySections[0];
    for (const s of spySections) {
      if (s.el.getBoundingClientRect().top <= line) current = s;
    }
    if (current) setNavActive(current.href);
  };

  // IntersectionObserver as requested (plus scroll sync for precision)
  const navIo = new IntersectionObserver(
    () => syncNavFromScroll(),
    { rootMargin: "-28% 0px -55% 0px", threshold: [0, 0.15, 0.4, 0.7] }
  );
  spySections.forEach((s) => navIo.observe(s.el));
  window.addEventListener("scroll", syncNavFromScroll, { passive: true });
  window.addEventListener("resize", syncNavFromScroll);
  syncNavFromScroll();

  /* Checkpoint dock magnification (gaussian + exp smoothing) */
  const dock = document.querySelector("[data-rb-dock]");
  const wireDock = (el) => {
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let px = -1e9;
    let py = -1e9;
    let active = false;
    let raf = 0;
    let last = 0;
    const scales = new WeakMap();

    const tick = (now) => {
      const dt = Math.min(48, now - (last || now));
      last = now;
      const k = 1 - Math.exp(-dt / 55);
      let moving = false;
      const vert = getComputedStyle(el).flexDirection === "column";

      [...el.children].forEach((it) => {
        if (!it.classList.contains("rb-dock__i")) return;
        const r = it.getBoundingClientRect();
        const c = vert ? r.top + r.height / 2 : r.left + r.width / 2;
        const d = (vert ? py : px) - c;
        const sigma = vert ? 46 : 64;
        const boost = vert ? 0.42 : 0.6;
        const want = active ? 1 + boost * Math.exp(-(d * d) / (2 * sigma * sigma)) : 1;
        const cur = scales.get(it) || 1;
        const nx = cur + (want - cur) * k;
        scales.set(it, nx);
        if (Math.abs(want - nx) > 0.002) moving = true;

        if (nx > 1.002) {
          const shift = ((nx - 1) * 30).toFixed(2);
          it.style.transform = vert
            ? `translate3d(${shift}px,0,0) scale(${nx.toFixed(4)})`
            : `translate3d(0,${(-(nx - 1) * 30).toFixed(2)}px,0) scale(${nx.toFixed(4)})`;
        } else {
          it.style.transform = "";
        }
        it.style.zIndex = nx > 1.15 ? "3" : "";
        it.classList.toggle("is-hot", nx > 1.18);
      });

      if (moving || active) raf = requestAnimationFrame(tick);
      else {
        raf = 0;
        last = 0;
      }
    };

    const go = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    el.addEventListener("pointermove", (e) => {
      px = e.clientX;
      py = e.clientY;
      active = true;
      go();
    });
    el.addEventListener("pointerleave", () => {
      active = false;
      go();
    });
  };
  wireDock(dock);

  dockLinks.forEach((a) => {
    a.addEventListener("click", () => {
      const href = a.getAttribute("href");
      navLinks.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === href));
      dockLinks.forEach((d) => d.classList.toggle("is-active", d === a));
      lockHref = href;
      lockUntil = performance.now() + 900;
    });
  });
  /* Checkpoint-style flee follower (checky-pet) with Royal Block logo */
  const pet = document.querySelector(".rb-pet");
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (pet && finePointer && !reduceMotion) {
    const SIZE = 72;
    const KEEP = 92;
    const rand = (a, b) => a + Math.random() * (b - a);
    let mx = -999;
    let my = -999;
    let x = 0;
    let y = 0;
    let moved = false;
    let visible = false;
    let raf = 0;
    let hideTimer = 0;

    const setVisible = (on) => {
      visible = on;
      pet.style.opacity = on ? "1" : "0";
      pet.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${on ? 1 : 0.62})`;
    };

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!moved) {
        moved = true;
        x = mx - KEEP;
        y = my + KEEP * 0.55;
      }
    };

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible || !moved) return;
      let dx = x - mx;
      let dy = y - my;
      let dist = Math.hypot(dx, dy);
      if (dist < 1) {
        dx = -1;
        dy = 0.6;
        dist = Math.hypot(dx, dy);
      }
      // Stay KEEP px away from cursor — chasing it makes it flee
      const tx = mx + (dx / dist) * KEEP;
      const ty = my + (dy / dist) * KEEP;
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      const px = Math.min(Math.max(x, 4), window.innerWidth - SIZE - 4);
      const py = Math.min(Math.max(y, 4), window.innerHeight - SIZE - 4);
      const face = mx < px ? -1 : 1;
      pet.style.transform = `translate3d(${px}px, ${py}px, 0) scaleX(${face})`;
    };

    const schedule = (showing) => {
      hideTimer = window.setTimeout(() => {
        if (document.hidden && !showing) {
          schedule(false);
          return;
        }
        setVisible(!showing);
        schedule(!showing);
      }, showing ? rand(22000, 40000) : rand(9000, 16000));
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(tick);

    // Appear shortly after first move, then blink in/out like Checkpoint
    const boot = window.setInterval(() => {
      if (!moved) return;
      clearInterval(boot);
      setVisible(true);
      schedule(true);
    }, 120);
  }

  /* ===== Background music: 3-track YouTube playlist (Checkpoint-style BGM) ===== */
  const bgmRoot = document.querySelector("[data-rb-bgm]");
  if (bgmRoot) {
    const TRACKS = [
      {
        id: "l0J2bDYH8HQ",
        title: "ANTI JUDAS CON LOS DIABLOS",
        artist: "YOVNGCHIMI × ANKHAL",
        start: 8,
      },
      {
        id: "L07aopAjZEY",
        title: "CINCINNATI",
        artist: "Ankhal × Nengo Flow",
        start: 0,
      },
      {
        id: "3kvHPgMUeno",
        title: "LMK",
        artist: "Ankhal × Totoy El Frío",
        start: 0,
      },
      {
        id: "VxQiw_9nd4w",
        title: "Mi Mejor Versión",
        artist: "Ankhal × Kris R.",
        start: 0,
      },
    ];

    const toggleBtn = bgmRoot.querySelector("[data-bgm-toggle]");
    const muteBtn = bgmRoot.querySelector("[data-bgm-mute]");
    const nextBtn = bgmRoot.querySelector("[data-bgm-next]");
    const volRange = bgmRoot.querySelector("[data-bgm-vol]");
    const eq = bgmRoot.querySelector("[data-bgm-eq]");
    const labelEl = bgmRoot.querySelector("[data-bgm-label]");
    const titleEl = bgmRoot.querySelector("[data-bgm-title]");
    const artistEl = bgmRoot.querySelector(".rb-bgm__artist");
    const playIco = bgmRoot.querySelector(".rb-bgm__ico--play");
    const pauseIco = bgmRoot.querySelector(".rb-bgm__ico--pause");
    const mount = document.getElementById("rb-yt");

    const LAST_KEY = "rb-bgm-last";
    const pickRandomIndex = (avoid) => {
      if (TRACKS.length <= 1) return 0;
      let i = Math.floor(Math.random() * TRACKS.length);
      let guard = 0;
      while (i === avoid && guard++ < 12) {
        i = Math.floor(Math.random() * TRACKS.length);
      }
      return i;
    };

    let lastId = "";
    try {
      lastId = localStorage.getItem(LAST_KEY) || "";
    } catch (_) {}
    let avoid = TRACKS.findIndex((t) => t.id === lastId);
    let trackIndex = pickRandomIndex(avoid);
    let player = null;
    let ready = false;
    let playing = false;
    let volume = Math.min(100, Math.max(0, parseInt(volRange?.value || "55", 10) || 55));
    let muted = false;
    let lastVol = volume || 55;
    let watchTimer = 0;
    let apiLoading = null;
    let switching = false;
    let unlockBound = false;

    const rememberTrack = () => {
      try {
        localStorage.setItem(LAST_KEY, track().id);
      } catch (_) {}
    };

    const track = () => TRACKS[trackIndex];
    const startAt = () => Number(track().start || 0);

    const setMeta = () => {
      const t = track();
      if (titleEl) titleEl.textContent = t.title;
      if (artistEl) artistEl.textContent = t.artist;
    };

    const setUi = () => {
      bgmRoot.classList.toggle("on", playing);
      toggleBtn?.classList.toggle("hint", !playing);
      toggleBtn?.setAttribute("aria-pressed", playing ? "true" : "false");
      toggleBtn?.setAttribute(
        "aria-label",
        playing ? "Pausar la música" : "Pulsa para activar la música"
      );
      // Icons: CSS .rb-bgm.on shows pause only; without .on shows play only
      if (playIco) {
        playIco.toggleAttribute("hidden", !!playing);
        playIco.style.display = playing ? "none" : "";
      }
      if (pauseIco) {
        pauseIco.toggleAttribute("hidden", !playing);
        pauseIco.style.display = playing ? "" : "none";
      }
      eq?.classList.toggle("idle", !playing);
      if (labelEl) labelEl.textContent = playing ? "Estás escuchando" : "Música de la web";
      bgmRoot.style.setProperty("--v", `${muted ? 0 : volume}%`);
      if (volRange) volRange.value = String(muted ? 0 : volume);
      setMeta();
    };

    const applyVolume = () => {
      if (!player || !ready) return;
      const v = muted ? 0 : volume;
      try {
        player.setVolume(v);
        if (v <= 0) player.mute();
        else player.unMute();
      } catch (_) {}
    };

    const ensureStart = () => {
      if (!player || !ready) return;
      const s = startAt();
      if (s <= 0) return;
      try {
        const t = Number(player.getCurrentTime?.() || 0);
        if (t < s - 0.2) player.seekTo(s, true);
      } catch (_) {}
    };

    const startWatch = () => {
      window.clearInterval(watchTimer);
      watchTimer = window.setInterval(() => {
        if (!player || !ready || !playing || switching) return;
        try {
          const s = startAt();
          const t = Number(player.getCurrentTime?.() || 0);
          const d = Number(player.getDuration?.() || 0);
          if (s > 0 && t < s - 0.25) player.seekTo(s, true);
          if (d > s + 1 && t >= d - 0.45) nextTrack(true);
        } catch (_) {}
      }, 400);
    };

    const loadApi = () => {
      if (window.YT && window.YT.Player) return Promise.resolve();
      if (apiLoading) return apiLoading;
      apiLoading = new Promise((resolve) => {
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          try {
            if (typeof prev === "function") prev();
          } catch (_) {}
          resolve();
        };
        if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
          const s = document.createElement("script");
          s.src = "https://www.youtube.com/iframe_api";
          s.async = true;
          document.head.appendChild(s);
        }
        const poll = window.setInterval(() => {
          if (window.YT && window.YT.Player) {
            clearInterval(poll);
            resolve();
          }
        }, 40);
      });
      return apiLoading;
    };

    const createPlayer = (autoplay) => {
      if (!mount || !window.YT || !window.YT.Player) return;
      if (player) return;
      const t = track();
      player = new YT.Player(mount.id, {
        width: 1,
        height: 1,
        videoId: t.id,
        playerVars: {
          autoplay: autoplay ? 1 : 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          start: t.start || 0,
        },
        events: {
          onReady: (e) => {
            ready = true;
            rememberTrack();
            try {
              const s = startAt();
              if (s > 0) e.target.seekTo(s, true);
              if (autoplay || playing) {
                // mute-first unlocks autoplay in most browsers
                e.target.mute();
                e.target.playVideo();
                window.setTimeout(() => {
                  if (muted) return;
                  try {
                    e.target.unMute();
                    applyVolume();
                  } catch (_) {}
                }, 180);
              } else {
                applyVolume();
              }
            } catch (_) {
              applyVolume();
            }
          },
          onStateChange: (e) => {
            if (e.data === 1) {
              playing = true;
              switching = false;
              rememberTrack();
              ensureStart();
              setUi();
              startWatch();
            } else if (e.data === 2) {
              if (!switching) {
                playing = false;
                setUi();
              }
            } else if (e.data === 0) {
              nextTrack(true);
            }
          },
        },
      });
    };

    const loadTrack = (autoplay) => {
      const t = track();
      setMeta();
      if (player && ready && typeof player.loadVideoById === "function") {
        switching = true;
        try {
          player.loadVideoById({
            videoId: t.id,
            startSeconds: t.start || 0,
          });
          applyVolume();
          if (autoplay) player.playVideo();
          else player.pauseVideo();
        } catch (_) {
          switching = false;
        }
        return;
      }
      if (window.YT && window.YT.Player) createPlayer(autoplay);
      else loadApi().then(() => createPlayer(autoplay));
    };

    const play = () => {
      playing = true;
      setUi();
      if (player && ready) {
        applyVolume();
        try {
          const s = startAt();
          const t = Number(player.getCurrentTime?.() || 0);
          if (s > 0 && t < s) player.seekTo(s, true);
          player.playVideo();
        } catch (_) {}
        startWatch();
        return;
      }
      if (window.YT && window.YT.Player) {
        createPlayer(true);
        return;
      }
      loadApi().then(() => createPlayer(true));
    };

    const pause = () => {
      playing = false;
      switching = false;
      setUi();
      window.clearInterval(watchTimer);
      if (player && ready) {
        try {
          player.pauseVideo();
        } catch (_) {}
      }
    };

    const nextTrack = (auto = false) => {
      trackIndex = pickRandomIndex(trackIndex);
      rememberTrack();
      setMeta();
      if (!player && !auto) {
        setUi();
        return;
      }
      playing = true;
      setUi();
      loadTrack(true);
    };

    const unlockAudio = () => {
      if (unlockBound) return;
      unlockBound = true;
      const kick = () => {
        if (playing && player && ready) {
          try {
            player.unMute();
            applyVolume();
            player.playVideo();
          } catch (_) {}
          return;
        }
        play();
      };
      ["pointerdown", "keydown", "touchstart", "click"].forEach((ev) => {
        window.addEventListener(ev, kick, { once: true, passive: true, capture: true });
      });
    };

    const bootRandomAutoplay = () => {
      rememberTrack();
      setMeta();
      setUi();
      playing = true;
      // Browsers often block unmuted autoplay: start muted, then unmute ASAP / on first gesture
      loadApi().then(() => {
        createPlayer(true);
        window.setTimeout(() => {
          if (!player || !ready) {
            unlockAudio();
            return;
          }
          try {
            player.mute();
            player.playVideo();
            window.setTimeout(() => {
              try {
                player.unMute();
                muted = false;
                applyVolume();
                // If still not audible/playing, wait for first gesture
                const st = player.getPlayerState?.();
                if (st !== 1) unlockAudio();
                else {
                  playing = true;
                  setUi();
                }
              } catch (_) {
                unlockAudio();
              }
            }, 250);
          } catch (_) {
            unlockAudio();
          }
        }, 120);
      });
    };

    toggleBtn?.addEventListener("click", () => {
      if (playing) pause();
      else play();
    });

    nextBtn?.addEventListener("click", () => {
      if (!player) {
        trackIndex = pickRandomIndex(trackIndex);
        rememberTrack();
        setMeta();
        play();
        return;
      }
      nextTrack(true);
    });

    muteBtn?.addEventListener("click", () => {
      if (muted || volume === 0) {
        muted = false;
        volume = lastVol || 55;
      } else {
        lastVol = volume || 55;
        muted = true;
      }
      applyVolume();
      setUi();
    });

    volRange?.addEventListener("input", () => {
      volume = Math.min(100, Math.max(0, parseInt(volRange.value, 10) || 0));
      muted = volume === 0;
      if (volume > 0) lastVol = volume;
      applyVolume();
      setUi();
    });

    bootRandomAutoplay();
  }
})();
