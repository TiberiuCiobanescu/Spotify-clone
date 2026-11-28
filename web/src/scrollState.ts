// Pune clasa „is-scrolled" pe zona din mijloc (.main-view) când nu mai ești sus de tot.
// polish.css o folosește ca să stingă lin ce trece pe sub marginea de sus.
// Se importă o singură dată, în App.tsx: import "./scrollState";

const update = (el: Element) => {
  el.classList.toggle("is-scrolled", el.scrollTop > 4);
};

document.addEventListener(
  "scroll",
  (e) => {
    const el = e.target;
    if (el instanceof Element && el.classList.contains("main-view")) update(el);
  },
  { capture: true, passive: true }
);

export {};