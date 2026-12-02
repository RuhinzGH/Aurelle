/* Aurelle: search, filters, sorting, bag, wishlist and animations. Plain JavaScript, no libraries. */
document.documentElement.classList.add("js");

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const cards = $$(".card");
const groups = $$(".group");
const chips = $$(".chip");
const searchInput = $("#search");
const brandSelect = $("#brand");
const sortSelect = $("#sort");
const result = $("#result");
const empty = $("#empty");

const state = { cat: "all", brand: "all", query: "", sort: "featured" };

/* Read each card once, so filtering is quick. */
cards.forEach((card, i) => {
  card.dataset.order = i;
  card.dataset.brand = $(".card__brand", card).textContent.trim();
  card.dataset.name = $(".card__name", card).textContent.trim();
  card.dataset.text = [
    card.dataset.brand,
    card.dataset.name,
    $(".card__meta", card).textContent,
    card.dataset.cat,
  ].join(" ").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); // "Lakmé" matches "lakme"
});

/* Brand dropdown, built from the products on the page. */
[...new Set(cards.map((c) => c.dataset.brand))]
  .sort((a, b) => a.localeCompare(b))
  .forEach((brand) => brandSelect.add(new Option(brand, brand)));

/* Product count on each category chip. */
chips.forEach((chip) => {
  const cat = chip.dataset.filter;
  const n = cat === "all" ? cards.length : cards.filter((c) => c.dataset.cat === cat).length;
  $("b", chip).textContent = n;
});

function matches(card) {
  if (state.cat !== "all" && card.dataset.cat !== state.cat) return false;
  if (state.brand !== "all" && card.dataset.brand !== state.brand) return false;
  const words = state.query.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/\s+/).filter(Boolean);
  return words.every((w) => card.dataset.text.includes(w));
}

const sorters = {
  featured: (a, b) => a.dataset.order - b.dataset.order,
  low: (a, b) => a.dataset.price - b.dataset.price,
  high: (a, b) => b.dataset.price - a.dataset.price,
  az: (a, b) => a.dataset.name.localeCompare(b.dataset.name),
};

function render() {
  let shown = 0;

  groups.forEach((group) => {
    const grid = $(".grid", group);
    const items = $$(".card", grid).sort(sorters[state.sort]);
    let visible = 0;

    items.forEach((card) => {
      const ok = matches(card);
      card.hidden = !ok;
      if (ok) {
        visible++;
        // restart the entrance animation so filtered results glide in
        card.style.animation = "none";
        void card.offsetWidth;
        card.style.animation = "";
        card.style.animationDelay = `${Math.min(visible, 8) * 40}ms`;
      }
      grid.appendChild(card); // re-append in sorted order
    });

    group.hidden = visible === 0;
    shown += visible;
  });

  empty.hidden = shown !== 0;
  const where = state.cat === "all" ? "all categories" : state.cat;
  result.textContent = `Showing ${shown} of ${cards.length} products in ${where}` +
    (state.brand !== "all" ? ` by ${state.brand}` : "") +
    (state.query ? ` matching "${state.query}"` : "");
}

function setCategory(cat) {
  state.cat = cat;
  chips.forEach((chip) => {
    const on = chip.dataset.filter === cat;
    chip.classList.toggle("is-active", on);
    chip.setAttribute("aria-pressed", on);
  });
  render();
}

/* Toolbar controls */
chips.forEach((chip) => chip.addEventListener("click", () => setCategory(chip.dataset.filter)));
searchInput.addEventListener("input", () => { state.query = searchInput.value.trim(); render(); });
brandSelect.addEventListener("change", () => { state.brand = brandSelect.value; render(); });
sortSelect.addEventListener("change", () => { state.sort = sortSelect.value; render(); });

/* Category tiles and footer links jump to the shop, filtered. */
$$(".cat, .footer a[data-filter]").forEach((el) =>
  el.addEventListener("click", (e) => {
    e.preventDefault();
    setCategory(el.dataset.filter);
    $("#shop").scrollIntoView({ behavior: "smooth" });
  })
);

/* Reset everything from the empty state. */
$("#reset").addEventListener("click", () => {
  searchInput.value = ""; brandSelect.value = "all"; sortSelect.value = "featured";
  Object.assign(state, { brand: "all", query: "", sort: "featured" });
  setCategory("all");
});

/* Search shortcuts: the header icon and the "/" key. */
function focusSearch() {
  $("#shop").scrollIntoView({ behavior: "smooth" });
  setTimeout(() => searchInput.focus({ preventScroll: true }), 450);
}
$("#searchJump").addEventListener("click", focusSearch);
document.addEventListener("keydown", (e) => {
  const typing = ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName);
  if (e.key === "/" && !typing) { e.preventDefault(); focusSearch(); }
  if (e.key === "Escape" && document.activeElement === searchInput) {
    searchInput.value = ""; state.query = ""; render(); searchInput.blur();
  }
});

/* Bag and wishlist (kept on this page only, for the demo). */
const bagCount = $("#bagCount");
const toast = $("#toast");
let bag = 0;
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

$$(".add").forEach((btn) =>
  btn.addEventListener("click", () => {
    const card = btn.closest(".card");
    bag++;
    bagCount.textContent = bag;
    bagCount.classList.remove("bump"); void bagCount.offsetWidth; bagCount.classList.add("bump");
    btn.classList.add("is-added");
    btn.textContent = "Added ✓";
    setTimeout(() => { btn.classList.remove("is-added"); btn.textContent = "Add to bag"; }, 1400);
    showToast(`Added to bag: ${card.dataset.brand}, ${card.dataset.name}`);
  })
);

$$(".wish").forEach((btn) =>
  btn.addEventListener("click", () => {
    const on = btn.getAttribute("aria-pressed") !== "true";
    btn.setAttribute("aria-pressed", on);
    btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop");
    const card = btn.closest(".card");
    showToast(on ? `Saved to wishlist: ${card.dataset.name}` : `Removed from wishlist: ${card.dataset.name}`);
  })
);

/* Newsletter (demo only: nothing is sent anywhere). */
$("#newsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  e.target.reset();
  showToast("Welcome to the Aurelle circle ✦");
});

/* Header: solid background after scrolling; mobile menu. */
const header = $(".header");
const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 30);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

const menuBtn = $("#menuBtn");
const nav = $("#nav");
menuBtn.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
});
$$("#nav a").forEach((a) => a.addEventListener("click", () => {
  nav.classList.remove("open");
  menuBtn.setAttribute("aria-expanded", "false");
}));

/* Reveal sections as they scroll into view. */
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        el.classList.add("in");
        io.unobserve(el);
        setTimeout(() => { el.style.transitionDelay = ""; }, 1300); // so hover effects aren't delayed later
      }
    });
  }, { threshold: 0.15 });
  $$(".reveal").forEach((el, i) => {
    el.style.transitionDelay = `${(i % 5) * 70}ms`;
    io.observe(el);
  });
} else {
  $$(".reveal").forEach((el) => el.classList.add("in"));
}

render();
