import marks from "@/lib/institution-marks.json";
import additionalMarks from "@/lib/additional-institution-marks.json";
import confirmedMarks from "@/lib/additional-verified-marks.json";
import catalogMarks from "@/lib/catalog-institution-marks.json";
import reviewedMarks from "@/lib/reviewed-institution-marks.json";
import { isUploadedProfileImage } from "./profile-image-url";

type InstitutionMark = { src: string } | { src: string; slot: number; columns: number; rows: number };

const institutionMarks: Record<string, number> = marks.slots;
const extraSlots: Record<string, number> = additionalMarks.slots;
const nameAliases: Record<string, string> = additionalMarks.aliases;
const verifiedSlots: Record<string, { slot: number; name: string }> = confirmedMarks.marks;
const catalogSlots: Record<string, { sheet: number; slot: number }> = catalogMarks.marks;
const catalogAliases: Record<string, string> = catalogMarks.aliases;
const registeredMarks: Record<string, { src: string }> = reviewedMarks;
const markDomains = [...new Set([
  ...Object.keys(institutionMarks), ...Object.keys(extraSlots), ...Object.keys(verifiedSlots),
])].sort((a, b) => b.length - a.length);
export const normalizeInstitutionName = (name: string) => name.replace(/\s+·\s+[A-Z]{2}$/, "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const verifiedNames = new Map(Object.entries(verifiedSlots).map(([domain, record]) => [normalizeInstitutionName(record.name), domain]));
const institutionAliases: readonly [RegExp, string][] = [
  [/^Imperial College London$/i, "imperial.ac.uk"],
  [/^Johns Hopkins University School of Medicine$/i, "hopkinsmedicine.org"],
  [/^University Hospital Southampton NHS Trust$/i, "uhs.nhs.uk"],
  [/Netherlands Cancer Institute|Antoni van Leeuwenhoek/i, "nki.nl"],
  [/Agency for Science, Technology and Research|\bA\*STAR\b/i, "a-star.edu.sg"],
  [/Swiss Cancer Research Foundation|Swiss Cancer League/i, "cancerresearch.ch"],
  [/National Institutes of Health/i, "nih.gov"],
  [/European Research Council|Horizon Europe|European Commission/i, "ec.europa.eu"],
  [/University of Oxford/i, "ox.ac.uk"], [/University of Cambridge/i, "cam.ac.uk"],
  [/Harvard/i, "harvard.edu"], [/Stanford/i, "stanford.edu"],
  [/National University of Singapore/i, "nus.edu.sg"],
  [/\bKAIST\b/i, "kaist.ac.kr"],
  [/\bMersey Care\b/i, "merseycare.nhs.uk"],
  [/\bNorthern Care Alliance\b/i, "northerncarealliance.nhs.uk"],
  [/\bLiverpool University Hospitals\b/i, "liverpoolft.nhs.uk"],
  [/\bThe Royal Marsden\b/i, "royalmarsden.nhs.uk"],
  [/\bManchester University NHS\b/i, "mft.nhs.uk"],
  [/\bUniversity Hospitals Bristol\b/i, "uhbristol.nhs.uk"],
  [/\bGreat Ormond Street\b/i, "gosh.nhs.uk"],
  [/\bUniversity College London Hospitals\b/i, "uclh.nhs.uk"],
  [/\bOxford University Hospitals\b/i, "ouh.nhs.uk"],
  [/Universidade de São Paulo/i, "usp.br"],
];

export function findInstitutionMark(name: string, website?: string | null, logoUrl?: string | null): InstitutionMark | undefined {
  const nameKey = normalizeInstitutionName(name);
  if (logoUrl && isUploadedProfileImage(logoUrl)) return { src: logoUrl };
  if (Object.hasOwn(registeredMarks, nameKey)) return { src: registeredMarks[nameKey].src };
  const key = (Object.hasOwn(catalogAliases, nameKey) ? catalogAliases[nameKey] : undefined) ?? existingMark(name, nameKey, website);
  const catalogMark = Object.hasOwn(catalogSlots, key) ? catalogSlots[key] : undefined;
  if (catalogMark) return {
    columns: catalogMarks.columns,
    rows: catalogMarks.rows[catalogMark.sheet],
    slot: catalogMark.slot,
    src: `/images/institutions/catalog-${catalogMark.sheet + 1}.webp`,
  };
  if (Object.hasOwn(verifiedSlots, key)) return { columns: confirmedMarks.columns, rows: confirmedMarks.rows, slot: verifiedSlots[key].slot, src: "/images/institutions/additional-verified.webp" };
  if (Object.hasOwn(extraSlots, key)) return { columns: additionalMarks.columns, rows: additionalMarks.rows, slot: extraSlots[key], src: "/images/institutions/additional-marks.webp" };
  if (Object.hasOwn(institutionMarks, key)) return { columns: marks.columns, rows: marks.rows, slot: institutionMarks[key], src: "/images/institutions/marks.webp" };
}

function existingMark(name: string, nameKey: string, website?: string | null) {
  if (/^(?:various\b|(?:multiple funders|conference organisers|pediatric cancer foundations|chinese universities)$)/i.test(name.trim())) return "";
  const domain = host(website);
  return markDomains.find(key => domain === key || domain.endsWith("." + key)) ?? nameAliases[nameKey] ??
    verifiedNames.get(nameKey) ?? institutionAliases.find(([pattern]) => pattern.test(name))?.[1] ?? "";
}

export function publicInstitutionLogo(organization: { verified: boolean; logoUrl: string | null }) {
  return organization.verified && organization.logoUrl && isUploadedProfileImage(organization.logoUrl) ? organization.logoUrl : null;
}

function host(website?: string | null) {
  if (!website) return "";
  try { return new URL(website).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; }
}
