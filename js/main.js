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
  el.style.transitionDelay = `${Math.min(i % 6, 4) * 60}ms`;
  io.observe(el);
});
