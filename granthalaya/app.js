const PAGE_SIZE = 24;
const THEME_KEY = "gurukul-theme";
const SAVED_KEY = "gurukul-desk";

const CHIPS = [
  { id: "upsc", re: /\bUPSC\b|\bCSE\b|\bCDS\b|\bNDA\b|\bCAPF\b|\bIFoS\b|\bEPFO\b/i },
  { id: "ssc", re: /\bSSC\b/i },
  { id: "rail", re: /\bRRB\b|\bRRC\b|Group D|Railways|\bALP\b/i },
  { id: "psc", re: /State PSC|Public Service Commission|UPPSC|BPSC|MPPSC|RPSC|TNPSC|GPSC|WBPSC|OPSC|HPSC|JPSC|Kerala PSC|TGPSC|\bPSCs\b/i },
  { id: "bank", re: /\bBank|\bIBPS\b|\bRBI\b|\bSBI\b|\bSEBI\b|\bNABARD\b|\bLIC\b|Insurance|Defence|Defense|Paramilitary|Indian Army|Indian Navy|Air Force|\bAFCAT\b|\bCDS\b/i },
  { id: "ncert", re: /NCERT|SCERT|ePathshala|DIKSHA|Samacheer|Balbharati/i },
  { id: "gate", re: /\bGATE\b|\bNEET\b|\bJEE\b|\bESE\b|\bIES\b|\bNPTEL\b/i },
  { id: "global", re: /\bIELTS\b|\bTOEFL\b|\bGRE\b|\bGMAT\b|\bSAT\b|\bACT\b|\bCFA\b|Standardized|Cambridge Assessment|Pearson/i },
  { id: "cs", re: /\bCS50\b|Machine Learning|freeCodeCamp|Hugging Face|Deep Learning|\bPython\b|\bAI\b|Computer Science/i },
  { id: "olymp", re: /Olympiad|\bIMO\b|\bIOI\b|\bICPC\b|\bUSACO\b|\bIPhO\b|\bIChO\b|github\.com/i },
];

const state = {
  items: [],
  q: "",
  section: "",
  license: "all",
  exams: new Set(),
  realm: "all",
  page: 1,
  view: "cards",
  saved: new Set(readSaved()),
};

const $ = (id) => document.getElementById(id);

function readSaved() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((key) => typeof key === "string") : [];
  } catch {
    return [];
  }
}

function writeSaved() {
  localStorage.setItem(SAVED_KEY, JSON.stringify([...state.saved]));
}

function esc(value) {
  const map = {
    "&": "&" + "amp;",
    "<": "&" + "lt;",
    ">": "&" + "gt;",
    '"': "&" + "quot;",
    "'": "&" + "#39;",
  };
  return String(value).replace(/[&<>"']/g, (ch) => map[ch]);
}

function keyOf(item) {
  return `${item.source}:${item.id}`;
}

function hostOf(url) {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function blob(item) {
  return `${item.name} ${item.content} ${item.tier} ${item.section} ${item.url} ${item.license}`;
}

function matches(item) {
  if (state.realm !== "all" && item.source !== state.realm) return false;
  if (state.section && item.section !== state.section) return false;
  if (state.license === "mirror" && !item.mirrorable) return false;
  if (state.license === "official" && item.mirrorable) return false;
  if (state.exams.size) {
    const text = blob(item);
    let hit = false;
    for (const chip of CHIPS) {
      if (state.exams.has(chip.id) && chip.re.test(text)) hit = true;
    }
    if (!hit) return false;
  }
  const terms = state.q.trim().toLowerCase().split(/\s+/).filter((term) => term.length > 1);
  if (!terms.length) return true;
  const hay = blob(item).toLowerCase();
  return terms.every((term) => hay.includes(term));
}

function filteredItems() {
  return state.items.filter(matches);
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => {
    el.hidden = true;
  }, 1600);
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const field = document.createElement("textarea");
      field.value = value;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.left = "-9999px";
      document.body.appendChild(field);
      field.select();
      const ok = document.execCommand("copy");
      field.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function seal(item) {
  return item.mirrorable
    ? '<span class="seal open">Open / Mirrorable</span>'
    : '<span class="seal only">Official Link Only</span>';
}

function card(item) {
  const where = item.source === "global" ? "Vishwa" : "Bharat";
  const saved = state.saved.has(keyOf(item));
  return `<article class="card" data-source="${item.source}">
    <p class="kicker">${esc(where)} · ${esc(item.tier)}</p>
    <h2>${esc(item.name)}</h2>
    <p class="summary">${esc(item.content)}</p>
    <p class="domain-line"><a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(hostOf(item.url))}</a>${seal(item)}</p>
    <p class="license">${esc(item.license)}</p>
    <div class="actions">
      <a class="primary" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">Open Portal</a>
      <button type="button" data-copy="${esc(keyOf(item))}">Copy URL</button>
      <button type="button" data-save="${esc(keyOf(item))}" aria-pressed="${saved}">${saved ? "Saved" : "Save to Desk"}</button>
    </div>
  </article>`;
}

function pageList(current, total) {
  const wanted = new Set([1, total, current - 1, current, current + 1]);
  const nums = [...wanted].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out = [];
  let prev = 0;
  for (const n of nums) {
    if (prev && n - prev > 1) out.push("…");
    out.push(n);
    prev = n;
  }
  return out;
}

function render() {
  const list = filteredItems();
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  if (state.page > pages) state.page = pages;
  const start = (state.page - 1) * PAGE_SIZE;
  const slice = list.slice(start, start + PAGE_SIZE);
  const results = $("results");
  results.classList.toggle("list", state.view === "list");
  if (!state.items.length) {
    results.innerHTML = '<p class="empty">Opening the granthalaya…</p>';
  } else if (!slice.length) {
    results.innerHTML = '<p class="empty">No portals match. Clear a filter or try a broader exam.</p>';
  } else {
    results.innerHTML = slice.map(card).join("");
  }
  const from = list.length ? start + 1 : 0;
  const to = start + slice.length;
  $("count").textContent = list.length
    ? `Showing ${from}–${to} of ${list.length}`
    : "Showing 0";

  const pager = $("pager");
  if (list.length <= PAGE_SIZE) {
    pager.hidden = true;
    pager.innerHTML = "";
  } else {
    pager.hidden = false;
    const nums = pageList(state.page, pages)
      .map((entry) =>
        entry === "…"
          ? '<span class="gap" aria-hidden="true">…</span>'
          : `<button type="button" data-page="${entry}" ${entry === state.page ? 'aria-current="page"' : ""}>${entry}</button>`,
      )
      .join("");
    pager.innerHTML = `<button type="button" data-page="prev" ${state.page === 1 ? "disabled" : ""}>Prev</button>${nums}<button type="button" data-page="next" ${state.page === pages ? "disabled" : ""}>Next</button>`;
  }
  $("desk-count").textContent = String(state.saved.size);
  renderDesk();
}

function renderDesk() {
  const box = $("desk-list");
  const rows = state.items.filter((item) => state.saved.has(keyOf(item)));
  if (!rows.length) {
    box.innerHTML = '<p class="empty">The desk is empty. Save a portal from the index.</p>';
    return;
  }
  box.innerHTML = rows
    .map(
      (item) => `<div class="saved-row">
        <a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.name)}</a>
        <span class="license">${esc(hostOf(item.url))}</span>
        <button type="button" data-save="${esc(keyOf(item))}">Remove</button>
      </div>`,
    )
    .join("");
}

function fillSections() {
  const select = $("section");
  const india = [];
  const global = [];
  const seen = new Set();
  for (const item of state.items) {
    if (seen.has(item.section)) continue;
    seen.add(item.section);
    (item.source === "global" ? global : india).push(item.section);
  }
  const option = (section) => `<option value="${esc(section)}">${esc(section)}</option>`;
  select.innerHTML = `<option value="">All sections</option><optgroup label="Bharatiya Pariksha">${india.map(option).join("")}</optgroup><optgroup label="Vishwa Vidya">${global.map(option).join("")}</optgroup>`;
}

function setRealmCounts() {
  const india = state.items.filter((item) => item.source === "india").length;
  const global = state.items.filter((item) => item.source === "global").length;
  $("count-all").textContent = String(india + global);
  $("count-india").textContent = String(india);
  $("count-global").textContent = String(global);
}

function download(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function savedRecords() {
  return state.items.filter((item) => state.saved.has(keyOf(item)));
}

function openLicense() {
  $("license").showModal();
}

function openDesk() {
  $("desk").hidden = false;
  $("backdrop").hidden = false;
  $("close-desk").focus();
}

function closeDesk() {
  $("desk").hidden = true;
  $("backdrop").hidden = true;
  $("open-desk").focus();
}

function applyTheme(mode) {
  if (mode === "sandhya") document.documentElement.dataset.theme = "sandhya";
  else delete document.documentElement.dataset.theme;
  localStorage.setItem(THEME_KEY, mode);
  $("theme").textContent = mode === "sandhya" ? "Pratah" : "Sandhya";
  document.querySelector('meta[name="theme-color"]').setAttribute("content", mode === "sandhya" ? "#141210" : "#FAF6EE");
}

document.addEventListener("click", (event) => {
  const realm = event.target.closest("[data-realm]");
  const exam = event.target.closest("[data-exam]");
  const lic = event.target.closest("[data-lic]");
  const view = event.target.closest("[data-view]");
  const pageBtn = event.target.closest("[data-page]");
  const copyBtn = event.target.closest("[data-copy]");
  const saveBtn = event.target.closest("[data-save]");

  if (realm) {
    state.realm = realm.dataset.realm;
    state.page = 1;
    document.querySelectorAll("[data-realm]").forEach((btn) => btn.setAttribute("aria-pressed", String(btn === realm)));
    render();
  } else if (exam) {
    const id = exam.dataset.exam;
    if (state.exams.has(id)) state.exams.delete(id);
    else state.exams.add(id);
    exam.setAttribute("aria-pressed", String(state.exams.has(id)));
    state.page = 1;
    render();
  } else if (lic) {
    state.license = lic.dataset.lic;
    state.page = 1;
    document.querySelectorAll("[data-lic]").forEach((btn) => btn.setAttribute("aria-pressed", String(btn === lic)));
    render();
  } else if (view) {
    state.view = view.dataset.view;
    document.querySelectorAll("[data-view]").forEach((btn) => btn.setAttribute("aria-pressed", String(btn === view)));
    render();
  } else if (pageBtn && !pageBtn.disabled) {
    const list = filteredItems();
    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (pageBtn.dataset.page === "prev") state.page = Math.max(1, state.page - 1);
    else if (pageBtn.dataset.page === "next") state.page = Math.min(pages, state.page + 1);
    else state.page = Number(pageBtn.dataset.page);
    render();
    $("results").scrollIntoView({ behavior: "smooth", block: "start" });
  } else if (copyBtn) {
    const item = state.items.find((row) => keyOf(row) === copyBtn.dataset.copy);
    if (!item) return;
    copyText(item.url).then((ok) => toast(ok ? "Link copied" : "Could not copy this link"));
  } else if (saveBtn) {
    const key = saveBtn.dataset.save;
    if (state.saved.has(key)) state.saved.delete(key);
    else state.saved.add(key);
    writeSaved();
    render();
  }
});

$("q").addEventListener("input", (event) => {
  state.q = event.target.value;
  state.page = 1;
  render();
});

$("section").addEventListener("change", (event) => {
  state.section = event.target.value;
  state.page = 1;
  render();
});

$("clear").addEventListener("click", () => {
  state.q = "";
  state.section = "";
  state.license = "all";
  state.exams.clear();
  state.realm = "all";
  state.page = 1;
  $("q").value = "";
  $("section").value = "";
  document.querySelectorAll("[data-realm]").forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.realm === "all")));
  document.querySelectorAll("[data-lic]").forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.lic === "all")));
  document.querySelectorAll("[data-exam]").forEach((btn) => btn.setAttribute("aria-pressed", "false"));
  render();
});

$("more-exams").addEventListener("click", () => {
  const open = $("chips").classList.toggle("is-open");
  const btn = $("more-exams");
  btn.setAttribute("aria-expanded", String(open));
  btn.textContent = open ? "Fewer exams" : "+ More Exams";
});

$("theme").addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "sandhya" ? "pratah" : "sandhya");
});

$("focus").addEventListener("click", () => {
  const on = document.body.classList.toggle("is-focus");
  $("focus").setAttribute("aria-pressed", String(on));
  $("focus").textContent = on ? "Exit focus" : "Focus";
});

$("open-license").addEventListener("click", openLicense);
$("open-license-2").addEventListener("click", openLicense);
$("close-license").addEventListener("click", () => $("license").close());
$("open-desk").addEventListener("click", openDesk);
$("close-desk").addEventListener("click", closeDesk);
$("backdrop").addEventListener("click", closeDesk);

$("export-json").addEventListener("click", () => {
  download("shishya-desk.json", JSON.stringify(savedRecords(), null, 2), "application/json");
});

$("export-text").addEventListener("click", () => {
  const text = savedRecords().map((item) => `${item.name}\n${item.url}`).join("\n\n");
  download("shishya-desk.txt", text || "No saved portals.", "text/plain");
});

$("to-top").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

window.addEventListener("scroll", () => {
  $("to-top").hidden = window.scrollY < 480;
}, { passive: true });

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!$("desk").hidden) closeDesk();
    if ($("license").open) $("license").close();
  }
  if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) {
    const tag = document.activeElement?.tagName || "";
    if (/input|textarea|select/i.test(tag)) return;
    event.preventDefault();
    $("q").focus();
  }
});

applyTheme(localStorage.getItem(THEME_KEY) === "sandhya" ? "sandhya" : "pratah");

Promise.all([fetch("data/links.json"), fetch("data/global_links.json")])
  .then(async ([indiaRes, globalRes]) => {
    if (!indiaRes.ok || !globalRes.ok) throw new Error("catalog");
    const [india, globalLinks] = await Promise.all([indiaRes.json(), globalRes.json()]);
    state.items = [
      ...india.map((item) => ({ ...item, source: "india" })),
      ...globalLinks.map((item) => ({ ...item, source: "global" })),
    ];
    fillSections();
    setRealmCounts();
    render();
  })
  .catch(() => {
    $("results").innerHTML = '<p class="empty">The catalogs could not be opened. Check data/links.json and data/global_links.json.</p>';
    $("count").textContent = "Catalog unavailable";
  });
