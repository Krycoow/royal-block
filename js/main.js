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

  const nav = document.getElementById("rb-nav");
  const onNavScroll = () => {
    if (!nav) return;
    nav.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  window.addEventListener("scroll", onNavScroll, { passive: true });
  onNavScroll();

  const orgBtn = document.querySelector("[data-org-toggle]");
  const orgMenu = document.querySelector(".rb-nav__menu");
  if (orgBtn && orgMenu) {
    orgBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = orgMenu.hasAttribute("hidden");
      if (open) orgMenu.removeAttribute("hidden");
      else orgMenu.setAttribute("hidden", "");
      orgBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", () => {
      orgMenu.setAttribute("hidden", "");
      orgBtn.setAttribute("aria-expanded", "false");
    });
    orgMenu.addEventListener("click", (e) => e.stopPropagation());
  }

  const burger = document.querySelector("[data-nav-burger]");
  const drawer = document.querySelector("[data-nav-drawer]");
  if (burger && drawer) {
    burger.addEventListener("click", () => {
      const open = drawer.hasAttribute("hidden");
      if (open) drawer.removeAttribute("hidden");
      else drawer.setAttribute("hidden", "");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    drawer.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        drawer.setAttribute("hidden", "");
        burger.setAttribute("aria-expanded", "false");
      });
    });
  }

  const linkPairs = [
    ["#inicio", ["#inicio"]],
    ["#integrantes", ["#integrantes"]],
    ["#jerarquia", ["#jerarquia"]],
    ["#vestimenta", ["#vestimenta"]],
    ["#sede", ["#sede"]],
    ["#filosofia", ["#filosofia"]],
    ["#actos", ["#actos", "#datos", "#objetivos"]],
  ];

  const allNavLinks = [
    ...document.querySelectorAll(".rb-nav__links > a"),
    ...document.querySelectorAll(".rb-nav__drawer a"),
    ...document.querySelectorAll(".rb-nav__menu a"),
  ];
  const orgToggle = document.querySelector("[data-org-toggle]");

  const sectionEls = ["inicio","integrantes","jerarquia","vestimenta","sede","filosofia","actos","datos","objetivos","identidad"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const spy = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const id = `#${visible.target.id}`;

      allNavLinks.forEach((l) => {
        const href = l.getAttribute("href");
        l.classList.toggle("is-active", href === id);
      });

      if (orgToggle) {
        const orgActive = ["#actos", "#datos", "#objetivos"].includes(id);
        orgToggle.classList.toggle("is-active", orgActive);
      }

      // Map identidad to postulación CTA only visually via hash; keep Inicio for inicio
      if (id === "#identidad") {
        document.querySelectorAll('.rb-nav__links > a[href="#inicio"]').forEach((a) => a.classList.remove("is-active"));
      }
    },
    { rootMargin: "-35% 0px -50% 0px", threshold: [0.08, 0.2, 0.4] }
  );
  sectionEls.forEach((s) => spy.observe(s));
})();