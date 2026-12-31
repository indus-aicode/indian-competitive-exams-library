import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Info,
  LayoutGrid,
  Moon,
  Search,
  Sun,
  Table2,
  X,
} from "lucide-react";
import {
  EXAM_CHIPS,
  GLOBAL_SECTIONS,
  INDIA_SECTIONS,
  SECTIONS,
  hostOf,
  matchesExam,
  regionOf,
  resources,
  sectionShort,
  type ExamId,
  type Resource,
} from "@/data/resources";

const SAVED_KEY = "adhyayan-saved";
const THEME_KEY = "adhyayan-theme";
const VIEW_KEY = "adhyayan-view";

type LicenseFilter = "all" | "mirror" | "official";
type ViewMode = "cards" | "table";

const MIRROR_COUNT = resources.filter((item) => item.mirrorable).length;

export function LibraryApp() {
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("");
  const [license, setLicense] = useState<LicenseFilter>("all");
  const [exams, setExams] = useState<ExamId[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [scope, setScope] = useState<"all" | "india" | "global">("all");
  const [shown, setShown] = useState(24);
  const [view, setView] = useState<ViewMode>("cards");
  const [saved, setSaved] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    try {
      const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]") as unknown;
      if (Array.isArray(raw)) {
        setSaved(raw.filter((id): id is number => typeof id === "number"));
      }
    } catch {
      setSaved([]);
    }
    const storedView = localStorage.getItem(VIEW_KEY);
    if (storedView === "cards" || storedView === "table") setView(storedView);
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    if (q) setQuery(q);
    const sec = params.get("section");
    if (sec && SECTIONS.includes(sec)) setSection(sec);
    const lic = params.get("license");
    if (lic === "mirror" || lic === "official" || lic === "all") setLicense(lic);
    const examParam = params.get("exams");
    if (examParam) {
      const allowed = new Set(EXAM_CHIPS.map((chip) => chip.id));
      setExams(
        examParam
          .split(",")
          .filter((id): id is ExamId => allowed.has(id as ExamId)),
      );
    }
    if (params.get("saved") === "1") setSavedOnly(true);
    const scopeParam = params.get("scope");
    if (scopeParam === "india" || scopeParam === "global" || scopeParam === "all") setScope(scopeParam);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
  }, [saved, ready]);

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (section) params.set("section", section);
    if (license !== "all") params.set("license", license);
    if (exams.length) params.set("exams", exams.join(","));
    if (savedOnly) params.set("saved", "1");
    if (scope !== "all") params.set("scope", scope);
    const next = params.toString();
    const path = `${window.location.pathname}${next ? `?${next}` : ""}`;
    window.history.replaceState(null, "", path);
  }, [query, section, license, exams, savedOnly, scope, ready]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }
      event.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const savedSet = useMemo(() => new Set(saved), [saved]);

  const filtered = useMemo(() => {
    const terms = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((term) => term.length > 1);
    return resources.filter((item) => {
      if (scope !== "all" && regionOf(item.section) !== scope) return false;
      if (section && item.section !== section) return false;
      if (license === "mirror" && !item.mirrorable) return false;
      if (license === "official" && item.mirrorable) return false;
      if (savedOnly && !savedSet.has(item.id)) return false;
      if (exams.length && !exams.some((id) => matchesExam(item, id))) return false;
      if (!terms.length) return true;
      return terms.every((term) => termMatches(item, term));
    });
  }, [query, section, license, exams, savedOnly, scope, savedSet]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (next === "dark") document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    localStorage.setItem(THEME_KEY, next);
  }

  function toggleExam(id: ExamId) {
    setExams((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function toggleSaved(id: number) {
    setSaved((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function copyLink(item: Resource) {
    const ok = await writeClipboard(item.url);
    setCopiedId(ok ? item.id : null);
    setToast(ok ? "Link copied" : "Could not copy this link");
    window.setTimeout(() => {
      setCopiedId((current) => (current === item.id ? null : current));
      setToast(null);
    }, 1800);
  }

  function setViewMode(next: ViewMode) {
    setView(next);
    localStorage.setItem(VIEW_KEY, next);
  }

  function chooseScope(next: "all" | "india" | "global") {
    setScope(next);
    if (section && next !== "all" && regionOf(section) !== next) setSection("");
  }

  function clearFilters() {
    setQuery("");
    setSection("");
    setLicense("all");
    setExams([]);
    setSavedOnly(false);
    setScope("all");
  }

  const filtersActive = Boolean(query.trim() || section || license !== "all" || exams.length || savedOnly || scope !== "all");
  const visible = filtered.slice(0, shown);

  useEffect(() => {
    setShown(24);
  }, [query, section, license, exams, savedOnly, scope]);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <a
        href="#results"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-sheet focus:px-3 focus:py-2"
      >
        Skip to results
      </a>

      <header className="border-b border-line">
        <div className="mx-auto max-w-6xl px-4 pb-5 pt-5 sm:pt-8">
          <div className="flex items-start justify-between gap-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber">
              Open-access directory · Verified December 2026
            </p>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-sheet px-3 text-sm font-semibold text-ink"
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            >
              {theme === "dark" ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
              <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
            </button>
          </div>

          <h1 className="mt-2 max-w-3xl font-display text-3xl leading-[1.05] text-ink sm:text-5xl">
            Indian Competitive Exams Digital Library
          </h1>
          <p className="mt-2 max-w-2xl text-base text-muted">
            {resources.length} verified portals. Indian exams from UPSC to Group D, plus global open textbooks,
            courses, research, and olympiads. Nothing is re-hosted.
          </p>
          <p className="mt-3 text-sm font-semibold text-ink">
            <span className="text-indigo">{resources.length} links</span>
            <span className="text-muted"> · </span>
            <span>{SECTIONS.length} sections</span>
            <span className="text-muted"> · </span>
            <span className="text-amber">{MIRROR_COUNT} safe to mirror</span>
          </p>

          <details className="mt-4 rounded-card border border-line bg-sheet">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold">
              <Info className="size-4 text-amber" aria-hidden="true" />
              Licensing & 2026 domain migrations
            </summary>
            <div className="grid gap-5 border-t border-line px-4 py-4 text-sm leading-relaxed sm:grid-cols-3">
              <div>
                <h2 className="font-display text-lg">Safe to mirror</h2>
                <p className="mt-1 text-muted">
                  With attribution: NPTEL (CC BY-NC-SA), Shodhganga (CC BY-NC-SA 4.0), data.gov.in (GODL),
                  CC BY BharatSkills PDFs, and CC BY 4.0 GitHub datasets.
                </p>
              </div>
              <div>
                <h2 className="font-display text-lg">Link only</h2>
                <p className="mt-1 text-muted">
                  Do not re-host NCERT textbooks, IGNOU eGyanKosh unless a unit is CC-tagged, NDLI (scraping is
                  banned), Balbharati, or NIMI manuals.
                </p>
              </div>
              <div>
                <h2 className="font-display text-lg">Domain shifts</h2>
                <ul className="mt-1 space-y-1 text-muted">
                  <li>SSC HQ → ssc.gov.in</li>
                  <li>Railways → rrb.indianrailways.gov.in and rrbapply.gov.in</li>
                  <li>SBI → sbi.bank.in</li>
                  <li>Telangana → tgpsc.gov.in and tgprb.in</li>
                  <li>NTA → nta.gov.in and examprepkaro.nta.gov.in</li>
                  <li>IAF → EdCIL portals</li>
                </ul>
              </div>
            </div>
          </details>
        </div>
      </header>

      <div className="sticky top-0 z-20 border-b border-line bg-paper">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <label htmlFor="library-search" className="sr-only">
              Search resources, exams, and URLs
            </label>
            <input
              ref={searchRef}
              id="library-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search UPSC, SSC, RRB Group D, GATE, a portal, or a URL"
              className="h-12 w-full rounded-full border border-line bg-sheet pr-11 pl-10 text-base text-ink placeholder:text-muted"
              type="search"
              autoComplete="off"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted"
                aria-label="Clear search"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Catalog">
            {(
              [
                ["all", "All catalogs"],
                ["india", "India exams"],
                ["global", "Global library"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={scope === id}
                onClick={() => chooseScope(id)}
                className={
                  scope === id
                    ? "inline-flex h-11 shrink-0 items-center rounded-full bg-ink px-4 text-sm font-semibold text-paper"
                    : "inline-flex h-11 shrink-0 items-center rounded-full border border-line bg-sheet px-4 text-sm font-semibold text-ink"
                }
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-muted">
              Section
              <select
                value={section}
                onChange={(event) => setSection(event.target.value)}
                className="mt-1 h-11 w-full rounded-lg border border-line bg-sheet px-3 text-sm font-medium normal-case tracking-normal text-ink"
              >
                <option value="">All sections</option>
                <optgroup label="India">
                  {INDIA_SECTIONS.map((item) => (
                    <option key={item} value={item}>
                      {sectionShort(item)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Global">
                  {GLOBAL_SECTIONS.map((item) => (
                    <option key={item} value={item}>
                      {sectionShort(item)}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
            <label className="block text-xs font-semibold uppercase tracking-wide text-muted">
              License / access
              <select
                value={license}
                onChange={(event) => setLicense(event.target.value as LicenseFilter)}
                className="mt-1 h-11 w-full rounded-lg border border-line bg-sheet px-3 text-sm font-medium normal-case tracking-normal text-ink"
              >
                <option value="all">All</option>
                <option value="mirror">Safe to mirror (CC / GODL)</option>
                <option value="official">Official link only</option>
              </select>
            </label>
          </div>

          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Topic filters">
            {EXAM_CHIPS.map((chip) => {
              const on = exams.includes(chip.id);
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleExam(chip.id)}
                  className={
                    on
                      ? "inline-flex h-11 shrink-0 items-center rounded-full bg-indigo px-3 text-sm font-semibold text-on-indigo"
                      : "inline-flex h-11 shrink-0 items-center rounded-full border border-line bg-sheet px-3 text-sm font-semibold text-ink"
                  }
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-line bg-sheet p-1" role="group" aria-label="Result layout">
              <button
                type="button"
                aria-pressed={view === "cards"}
                onClick={() => setViewMode("cards")}
                className={
                  view === "cards"
                    ? "inline-flex h-9 items-center gap-1 rounded-full bg-indigo px-3 text-sm font-semibold text-on-indigo"
                    : "inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm font-semibold text-ink"
                }
              >
                <LayoutGrid className="size-4" aria-hidden="true" />
                Cards
              </button>
              <button
                type="button"
                aria-pressed={view === "table"}
                onClick={() => setViewMode("table")}
                className={
                  view === "table"
                    ? "inline-flex h-9 items-center gap-1 rounded-full bg-indigo px-3 text-sm font-semibold text-on-indigo"
                    : "inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm font-semibold text-ink"
                }
              >
                <Table2 className="size-4" aria-hidden="true" />
                Table
              </button>
            </div>
            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((value) => !value)}
              className={
                savedOnly
                  ? "inline-flex h-11 items-center gap-2 rounded-full bg-amber px-3 text-sm font-semibold text-on-indigo"
                  : "inline-flex h-11 items-center gap-2 rounded-full border border-line bg-sheet px-3 text-sm font-semibold text-ink"
              }
            >
              <Bookmark className="size-4" aria-hidden="true" />
              Saved only
              <span className="tabular-nums">{saved.length}</span>
            </button>
            {filtersActive ? (
              <button type="button" onClick={clearFilters} className="h-11 px-2 text-sm font-semibold text-indigo">
                Clear filters
              </button>
            ) : null}
            <p className="ml-auto text-sm text-muted" aria-live="polite">
              Showing {Math.min(shown, filtered.length)} of {filtered.length}
              {filtered.length === resources.length ? " verified resources" : ` matches · ${resources.length} total`}
            </p>
          </div>
        </div>
      </div>

      <main id="results" className="mx-auto max-w-6xl px-4 py-5">
        {filtered.length === 0 ? (
          <div className="rounded-card border border-dashed border-line bg-sheet px-6 py-12 text-center">
            <Search className="mx-auto size-8 text-amber" aria-hidden="true" />
            <h2 className="mt-3 font-display text-2xl">No matching portals</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              {savedOnly && saved.length === 0
                ? "You have not saved any portals yet. Bookmark one from the full directory."
                : "Try a broader exam chip, or clear the section and license filters."}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex h-11 items-center rounded-full bg-indigo px-4 text-sm font-semibold text-on-indigo"
            >
              Show the full catalog
            </button>
          </div>
        ) : view === "cards" ? (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((item) => (
              <li key={item.id} className="min-w-0">
                <article className="flex h-full flex-col gap-3 rounded-card border border-line bg-sheet p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-amber">
                      {regionOf(item.section) === "global" ? "Global · " : "India · "}
                      {item.tier}
                    </p>
                    <SaveButton saved={savedSet.has(item.id)} onToggle={() => toggleSaved(item.id)} name={item.name} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted">{sectionShortLabel(item.section)}</p>
                    <h2 className="mt-1 font-display text-xl leading-snug">{item.name}</h2>
                    <p className="mt-2 text-sm text-muted">{item.content}</p>
                  </div>
                  <p className="text-xs leading-relaxed text-muted">{item.license}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-2">
                    <LicenseBadge mirrorable={item.mirrorable} />
                    <span className="min-w-0 truncate text-xs text-muted" title={item.url}>
                      {hostOf(item.url)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-indigo px-3 text-sm font-semibold text-on-indigo"
                    >
                      Open portal
                      <ExternalLink className="size-4" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => void copyLink(item)}
                      className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-3 text-sm font-semibold"
                    >
                      {copiedId === item.id ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                      {copiedId === item.id ? "Copied" : "Copy link"}
                    </button>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <div className="overflow-x-auto rounded-card border border-line">
            <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
              <caption className="sr-only">Filtered verified exam portals</caption>
              <thead className="bg-indigo-soft text-xs uppercase tracking-wide text-ink">
                <tr>
                  <th scope="col" className="px-3 py-3 font-semibold">#</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Resource</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Best for</th>
                  <th scope="col" className="px-3 py-3 font-semibold">License</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => (
                  <tr key={item.id} className="border-t border-line bg-sheet align-top">
                    <td className="px-3 py-3 tabular-nums text-muted">{item.id}</td>
                    <td className="max-w-xs px-3 py-3">
                      <p className="font-semibold">{item.name}</p>
                      <p className="mt-1 text-xs text-muted">
                        {sectionShortLabel(item.section)} · {item.tier}
                      </p>
                      <p className="mt-1 truncate text-xs text-muted" title={item.url}>
                        {hostOf(item.url)}
                      </p>
                    </td>
                    <td className="max-w-sm px-3 py-3 text-muted">{item.content}</td>
                    <td className="px-3 py-3">
                      <LicenseBadge mirrorable={item.mirrorable} />
                      <p className="mt-2 max-w-xs text-xs text-muted">{item.license}</p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-11 items-center gap-1 rounded-full bg-indigo px-3 text-sm font-semibold text-on-indigo"
                        >
                          Open
                          <ExternalLink className="size-4" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => void copyLink(item)}
                          className="inline-flex h-11 items-center rounded-full border border-line px-3 text-sm font-semibold"
                        >
                          {copiedId === item.id ? "Copied" : "Copy"}
                        </button>
                        <SaveButton saved={savedSet.has(item.id)} onToggle={() => toggleSaved(item.id)} name={item.name} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {filtered.length > shown ? (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setShown((count) => count + 24)}
              className="inline-flex h-11 items-center rounded-full border border-line bg-sheet px-5 text-sm font-semibold"
            >
              Show {Math.min(24, filtered.length - shown)} more
            </button>
          </div>
        ) : null}
      </main>

      <footer className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted">
          URLs are reproduced as verified and are not rewritten. Mega-repositories unlock far more material than
          these {resources.length} portal rows. Press / to search. Cards load 24 at a time.
        </p>
      </footer>

      {toast ? (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-full bg-indigo px-4 py-2 text-sm font-semibold text-on-indigo shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}

async function writeClipboard(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* fall through to a hidden textarea */
  }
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

function sectionShortLabel(section: string): string {
  return sectionShort(section);
}

function termMatches(item: Resource, term: string): boolean {
  const blob = `${item.name} ${item.content} ${item.tier} ${item.url} ${item.license}`.toLowerCase();
  if (blob.includes(term)) return true;
  const tagged = `${item.name} ${item.content} ${item.tier}`;
  return EXAM_CHIPS.some((chip) => chip.label.toLowerCase().includes(term) && chip.re.test(tagged));
}

function LicenseBadge({ mirrorable }: { mirrorable: boolean }) {
  return (
    <span
      className={
        mirrorable
          ? "inline-flex h-6 items-center rounded-full bg-indigo-soft px-2 text-xs font-semibold text-indigo"
          : "inline-flex h-6 items-center rounded-full bg-amber-soft px-2 text-xs font-semibold text-amber"
      }
    >
      {mirrorable ? "Safe to mirror" : "Link only"}
    </span>
  );
}

function SaveButton({ saved, onToggle, name }: { saved: boolean; onToggle: () => void; name: string }) {
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from saved` : `Save ${name}`}
      onClick={onToggle}
      className={
        saved
          ? "inline-flex size-11 items-center justify-center rounded-full bg-amber-soft text-amber"
          : "inline-flex size-11 items-center justify-center rounded-full border border-line text-ink"
      }
    >
      <Bookmark className="size-4" aria-hidden="true" fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
