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

export const SECTION_SHORT = [
  "1 · National OER & NCERT",
  "2 · ITI & Group D skills",
  "3 · State textbooks",
  "4 · GitHub datasets",
  "5 · UPSC, policy & law",
  "6 · SSC & Railways",
  "7 · Banking & defence",
  "8 · State PSCs",
  "9 · Group C/D & police",
  "10 · Entrance & teaching",
];

export function sectionShort(section: string): string {
  const index = SECTIONS.indexOf(section);
  return index >= 0 ? (SECTION_SHORT[index] ?? section) : section;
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
