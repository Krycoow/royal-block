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

  const dockLinks = [...document.querySelectorAll(".rb-dock__i")];
  dockLinks.forEach((a) => {
    a.addEventListener("click", () => {
      a.classList.remove("is-pressed");
      // force reflow for replay
      void a.offsetWidth;
      a.classList.add("is-pressed");
      window.setTimeout(() => a.classList.remove("is-pressed"), 280);
    });
  });

  const sectionMap = [
    { id: "inicio", href: "#inicio" },
    { id: "integrantes", href: "#integrantes" },
    { id: "jerarquia", href: "#jerarquia" },
    { id: "vestimenta", href: "#vestimenta" },
    { id: "sede", href: "#sede" },
    { id: "filosofia", href: "#filosofia" },
    { id: "actos", href: "#actos" },
    { id: "datos", href: "#actos" },
    { id: "objetivos", href: "#actos" },
    { id: "identidad", href: "#identidad" },
  ];

  const spy = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const hit = sectionMap.find((s) => s.id === visible.target.id);
      if (!hit) return;
      dockLinks.forEach((a) => {
        const isOn = a.getAttribute("href") === hit.href;
        a.classList.toggle("is-active", isOn);
      });
    },
    { rootMargin: "-35% 0px -50% 0px", threshold: [0.08, 0.25, 0.45] }
  );

  [...new Set(sectionMap.map((s) => s.id))]
    .map((id) => document.getElementById(id))
    .filter(Boolean)
    .forEach((el) => spy.observe(el));
})();