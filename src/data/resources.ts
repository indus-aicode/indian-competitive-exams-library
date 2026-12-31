import links from "@/data/links.json";

export type Resource = {
  id: number;
  section: string;
  tier: string;
  name: string;
  url: string;
  content: string;
  license: string;
  mirrorable: boolean;
};

export const resources = links as Resource[];

export const SECTIONS = [...new Set(resources.map((item) => item.section))];

export function regionOf(section: string): "india" | "global" {
  return section.startsWith("Global:") ? "global" : "india";
}

export const INDIA_SECTIONS = SECTIONS.filter((section) => regionOf(section) === "india");
export const GLOBAL_SECTIONS = SECTIONS.filter((section) => regionOf(section) === "global");

const SECTION_LABELS: Record<string, string> = {
  "1. National OER, NCERT, Digital Libraries & Free Coaching": "1 · National OER & NCERT",
  "2. Vocational, ITI & Group D / Technical Skill Portals": "2 · ITI & Group D skills",
  "3. State SCERT & State Board Open Textbook Portals": "3 · State textbooks",
  "4. Open-Source GitHub Repositories & Machine-Readable Datasets": "4 · GitHub datasets",
  "5. UPSC, Current Affairs, Policy, Law & Government Data Portals": "5 · UPSC, policy & law",
  "6. SSC (HQ & 9 Regions) & Railways (Unified, 21 RRBs & RRC Group D)": "6 · SSC & Railways",
  "7. Banking, Insurance, Financial Regulators & Defence / Paramilitary": "7 · Banking & defence",
  "8. All 29 Indian State Public Service Commissions (State PSCs)": "8 · State PSCs",
  "9. State Subordinate Services (Group C & D) & State Police Boards": "9 · Group C/D & police",
  "10. National Entrance, Engineering, Medical, Research & Teaching Portals": "10 · Entrance & teaching",
  "Global: Open Textbooks & OER": "Open textbooks & OER",
  "Global: Digital Libraries & Archives": "Digital libraries",
  "Global: University OCW & MOOCs": "University OCW & MOOCs",
  "Global: Research & Preprint Archives": "Research & preprints",
  "Global: Standardized & Professional Exams": "Standardized exams",
  "Global: Civil Service & Policy Data": "Civil service & data",
  "Global: CS, AI/ML & Tech Curricula": "CS, AI & tech",
  "Global: Olympiads & Open GitHub Repos": "Olympiads & GitHub",
};

export function sectionShort(section: string): string {
  return SECTION_LABELS[section] ?? section.replace(/^Global:\s*/, "");
}

export const EXAM_CHIPS = [
  { id: "upsc", label: "UPSC", re: /\bUPSC\b|\bCSE\b|\bCDS\b|\bNDA\b|\bCAPF\b|\bIFoS\b|\bEPFO\b/i },
  { id: "ssc", label: "SSC", re: /\bSSC\b/i },
  {
    id: "rail",
    label: "Railways / Group D",
    re: /\bRRB\b|\bRRC\b|Group D|Railways|\bALP\b/i,
  },
  {
    id: "bank",
    label: "Banking",
    re: /\bBank|\bIBPS\b|\bRBI\b|\bSBI\b|\bSEBI\b|\bNABARD\b|\bLIC\b|Insurance|\bSIDBI\b|\bEXIM\b|\bGIC\b/i,
  },
  {
    id: "psc",
    label: "State PSC",
    re: /State PSC|State PCS|Public Service Commission|\bPSCs\b|UPPSC|BPSC|MPPSC|RPSC|TNPSC|\bKPSC\b|GPSC|WBPSC|OPSC|\bAPSC\b|HPSC|JPSC|CGPSC|\bPPSC\b|JKPSC|UKPSC|TGPSC|HPPSC|Kerala PSC|Goa PSC/i,
  },
  {
    id: "gate",
    label: "GATE / Engineering",
    re: /\bGATE\b|\bESE\b|\bIES\b|Engineering|\bNPTEL\b|\bBARC\b|\bISRO\b/i,
  },
  { id: "neet", label: "NEET / JEE", re: /\bNEET\b|\bJEE\b/i },
  {
    id: "ncert",
    label: "NCERT / SCERT",
    re: /NCERT|SCERT|ePathshala|DIKSHA|textbook|Samacheer|Balbharati/i,
  },
  { id: "texts", label: "Open textbooks", re: /OpenStax|LibreTexts|Open Textbook|Wikibooks|CK-12|Pressbooks/i },
  { id: "mooc", label: "MOOCs / OCW", re: /\bOCW\b|\bMOOC\b|Coursera|\bedX\b|OpenLearn|Khan Academy|Class Central|Saylor/i },
  { id: "research", label: "Research", re: /arXiv|bioRxiv|medRxiv|PubMed|preprint|\bDOAJ\b|\bCORE\b|Semantic Scholar/i },
  { id: "cs", label: "CS / AI", re: /\bCS50\b|Machine Learning|freeCodeCamp|Hugging Face|Deep Learning|algorithm|Python/i },
  { id: "olymp", label: "Olympiads", re: /Olympiad|\bIMO\b|\bIOI\b|\bICPC\b|\bUSACO\b|\bIPhO\b|\bIChO\b/i },
  { id: "odata", label: "Open data", re: /World Bank|UNESCO|\bOECD\b|Gapminder|Our World in Data|Open Data/i },
] as const;

export type ExamId = (typeof EXAM_CHIPS)[number]["id"];

export function matchesExam(resource: Resource, examId: ExamId): boolean {
  const chip = EXAM_CHIPS.find((item) => item.id === examId);
  if (!chip) return false;
  return chip.re.test(`${resource.name} ${resource.content} ${resource.tier}`);
}

export function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}
