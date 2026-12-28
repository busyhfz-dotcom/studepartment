import type { OpportunityIngestionRecord } from "../ingestion";
import { topicSlugsFor } from "./classify";
import { mapWithConcurrency } from "./http";
import { programmePagePublished } from "./programme-registry";
import type { OpportunitySourceConnector } from "./types";

const academy = "https://acmedsci.ac.uk/grants-and-programmes/grants";
const kmu = "https://enroll.kmu.edu.tw";
const nihr = "https://sphr.nihr.ac.uk/prevention";
const barts = "https://www.bartscharity.org.uk";

type Round = OpportunityIngestionRecord & {
  evidence?: readonly { url: string; match: string }[];
  reviewedOn?: string;
  deadline: string;
  opens?: string;
};

const taiwanScholarship = {
  sourceUrl: kmu + "/scholarships/",
  applicationUrl: kmu + "/admission-application/",
  organization: { name: "Kaohsiung Medical University", type: "UNIVERSITY", website: kmu, countryCode: "TW" },
  countryCode: "TW",
  deadline: "2027-03-15T17:00:00+08:00",
  opens: "2026-12-28T09:00:00+08:00",
  evidence: [
    { url: kmu + "/scholarships/", match: "KMU International Student Scholarship" },
    { url: kmu + "/admission-application/", match: "March 15, 2027, 17:00" },
  ],
  topicSlugs: topicSlugsFor("medicine, public health, biomedical sciences and clinical research"),
} as const;

const rounds: readonly Round[] = [
  {
    sourceRecordId: "dk-clinical-emerging-27",
    title: "Clinical Emerging Investigator",
    type: "GRANT",
    sourceUrl: "https://novonordiskfonden.dk/en/grant/clinical-emerging-investigator",
    deadline: "2027-01-20T14:00:00+01:00",
    countryCode: "DK",
    organization: {"name":"Novo Nordisk Foundation","type":"FOUNDATION","website":"https://novonordiskfonden.dk"},
    description: "Early-career physicians combine clinical research with hospital practice in Denmark.",
    metadata: {"eligibilitySummary":"For medical doctors who have not yet reached associate professor rank. The award supports 20–60% research time at a Danish institution.","awardMax":12500000,"awardCurrency":"DKK"},
    evidence: [{ url: "https://novonordiskfonden.dk/en/grant/clinical-emerging-investigator", match: "20 January 2027" }],
    topicSlugs: topicSlugsFor("Clinical Emerging Investigator Early-career physicians combine clinical research with hospital practice in Denmark."),
  },
  {
    sourceRecordId: "dk-clinical-ascending-27",
    title: "Borregaard Clinical Ascending Investigator",
    type: "GRANT",
    sourceUrl: "https://novonordiskfonden.dk/en/grant/borregaard-clinical-ascending-investigator",
    deadline: "2027-01-20T14:00:00+01:00",
    countryCode: "DK",
    organization: {"name":"Novo Nordisk Foundation","type":"FOUNDATION","website":"https://novonordiskfonden.dk"},
    description: "Five-year award for a specialist physician leading clinical research alongside patient care.",
    metadata: {"eligibilitySummary":"For qualified specialist physicians employed full-time in Danish hospital practice. Academic rank, clinical work and host rules apply.","awardMax":11000000,"awardCurrency":"DKK"},
    evidence: [{ url: "https://novonordiskfonden.dk/en/grant/borregaard-clinical-ascending-investigator", match: "20 January 2027" }],
    topicSlugs: topicSlugsFor("Borregaard Clinical Ascending Investigator Five-year award for a specialist physician leading clinical research alongside patient care."),
  },
  {
    sourceRecordId: "dk-tandem-27",
    title: "Tandem Programme for Basic and Clinical Research",
    type: "GRANT",
    sourceUrl: "https://novonordiskfonden.dk/grant/tandem-programme-translational-research-collaboration-between-basic-and-clinical-researchers",
    deadline: "2027-01-21T14:00:00+01:00",
    countryCode: "DK",
    organization: {"name":"Novo Nordisk Foundation","type":"FOUNDATION","website":"https://novonordiskfonden.dk"},
    description: "Four years of translational research linking basic science and clinical practice.",
    metadata: {"eligibilitySummary":"A basic scientist and a patient-facing clinical researcher apply together. The main applicant must hold at least 75% employment at a Danish non-profit host. The partner may be abroad.","awardMin":11000000,"awardMax":13000000,"awardCurrency":"DKK"},
    evidence: [{ url: "https://novonordiskfonden.dk/grant/tandem-programme-translational-research-collaboration-between-basic-and-clinical-researchers", match: "21 January 2027" }],
    topicSlugs: topicSlugsFor("Tandem Programme for Basic and Clinical Research Four years of translational research linking basic science and clinical practice."),
  },
  {
    sourceRecordId: "vr-health-27",
    title: "Research Project Grant in Medicine and Health",
    type: "GRANT",
    sourceUrl: "https://www.vr.se/english/applying-for-funding/calls/2026-11-11-research-project-grant-within-medicine-and-health.html",
    deadline: "2027-03-09",
    opens: "2027-02-03",
    countryCode: "SE",
    organization: {"name":"Swedish Research Council","type":"FOUNDATION","website":"https://www.vr.se"},
    description: "Upcoming investigator-led medical research call. The Council has announced the dates. Confirm the closing time once the full call is available.",
    metadata: {"eligibilitySummary":"See the Swedish Research Council announcement for final eligibility and host conditions."},
    evidence: [{ url: "https://www.vr.se/english/applying-for-funding/calls/2026-11-11-research-project-grant-within-medicine-and-health.html", match: "03 February - 09 March 2027" }],
    topicSlugs: topicSlugsFor("Research Project Grant in Medicine and Health Upcoming investigator-led medical research call. The Council has announced the dates. Confirm the closing time once the full call is available."),
  },
  {
    sourceRecordId: "nordforsk-women-27",
    title: "Towards Health Equality — Nordic-Baltic Research on Women’s Health",
    type: "GRANT",
    sourceUrl: "https://www.aka.fi/en/research-funding/apply-for-funding/calls-for-applications/international-calls/nordforsk-call-towards-health-equality-transdisciplinary-research-on-womens-health/",
    deadline: "2027-03-02T13:00:00+01:00",
    countryCode: null,
    organization: {"name":"NordForsk","type":"FOUNDATION","website":"https://www.nordforsk.org"},
    description: "Transdisciplinary research into prevention, diagnosis, treatment and health equality for women. Published by the Research Council of Finland.",
    metadata: {"eligibilitySummary":"Nordic and Baltic research consortia. The NOK 15 million cap applies to Nordic consortia. Check partner and national conditions.","awardMax":15000000,"awardCurrency":"NOK","fundingRegion":"Europe"},
    evidence: [{ url: "https://www.aka.fi/en/research-funding/apply-for-funding/calls-for-applications/international-calls/nordforsk-call-towards-health-equality-transdisciplinary-research-on-womens-health/", match: "2 March 2027 at 13.00 CET" }],
    topicSlugs: topicSlugsFor("Towards Health Equality — Nordic-Baltic Research on Women’s Health Transdisciplinary research into prevention, diagnosis, treatment and health equality for women. Published by the Research Council of Finland."),
  },
  {
    sourceRecordId: "snsf-project-27",
    title: "SNSF Project Funding — April 2027",
    type: "GRANT",
    sourceUrl: "https://www.snf.ch/en/WAvYcY7awAUGolST/funding/projects/project-funding",
    deadline: "2027-04-01T17:00:00+02:00",
    countryCode: "CH",
    organization: {"name":"Swiss National Science Foundation","type":"FOUNDATION","website":"https://www.snf.ch"},
    description: "Investigator-led research across disciplines, including medicine and life sciences. The CHF 3 million ceiling applies to collaborations with at least three applicants. The usual annual cap is CHF 250,000 per applicant.",
    metadata: {"eligibilitySummary":"Independent researchers at eligible Swiss institutions. Duration and team size determine the applicable total.","awardMin":100000,"awardMax":3000000,"awardCurrency":"CHF"},
    evidence: [{ url: "https://www.snf.ch/en/WAvYcY7awAUGolST/funding/projects/project-funding", match: "01.04.2027 17:00 CEST" }],
    topicSlugs: topicSlugsFor("SNSF Project Funding — April 2027 Investigator-led research across disciplines, including medicine and life sciences. The CHF 3 million ceiling applies to collaborations with at least three applicants. The usual annual cap is CHF 250,000 per applicant."),
  },
  {
    sourceRecordId: "snsf-starting-27",
    title: "SNSF Starting Grants 2027",
    type: "GRANT",
    sourceUrl: "https://www.snf.ch/en/B9wb55x8qyNWmy1n/news/snsf-starting-grants-2027",
    deadline: "2027-05-04T17:00:00+02:00",
    opens: "2027-02-01",
    countryCode: "CH",
    organization: {"name":"Swiss National Science Foundation","type":"FOUNDATION","website":"https://www.snf.ch"},
    description: "Research leadership funding across disciplines, including medicine. The listed ceiling covers project funds. A salary may be added where eligible.",
    metadata: {"eligibilitySummary":"Applicants need a Swiss connection and research experience after a doctorate, medical degree or equivalent qualification.","awardMax":1000000,"awardCurrency":"CHF"},
    evidence: [{ url: "https://www.snf.ch/en/B9wb55x8qyNWmy1n/news/snsf-starting-grants-2027", match: "04.05.2027 17:00 CEST" }],
    topicSlugs: topicSlugsFor("SNSF Starting Grants 2027 Research leadership funding across disciplines, including medicine. The listed ceiling covers project funds. A salary may be added where eligible."),
  },
  {
    sourceRecordId: "kwf-poc-27",
    title: "KWF Proof of Concept 2027-1",
    type: "GRANT",
    sourceUrl: "https://www.kwf.nl/en/forresearchers/funding",
    deadline: "2027-02-02T12:00:00+01:00",
    countryCode: "NL",
    organization: {"name":"KWF Dutch Cancer Society","type":"FOUNDATION","website":"https://www.kwf.nl"},
    description: "Funding to advance a validated cancer research result toward implementation, such as regulatory preparation or external expertise.",
    metadata: {"eligibilitySummary":"Only innovations from ongoing KWF projects or projects completed within the last year."},
    evidence: [{ url: "https://www.kwf.nl/en/forresearchers/funding", match: "2 February 2027 (12:00 noon)" }],
    topicSlugs: topicSlugsFor("KWF Proof of Concept 2027-1 Funding to advance a validated cancer research result toward implementation, such as regulatory preparation or external expertise."),
  },
  {
    sourceRecordId: "jsps-standard-round2-27",
    title: "JSPS Standard Postdoctoral Fellowship — FY2027 Second Round",
    type: "FELLOWSHIP",
    sourceUrl: "https://www.jsps.go.jp/english/e-fellow/e-ippan/appliguidelines.html",
    deadline: "2027-04-23T17:00:00+09:00",
    countryCode: "JP",
    organization: {"name":"Japan Society for the Promotion of Science","type":"FOUNDATION","website":"https://www.jsps.go.jp"},
    description: "Research fellowship at a host institution in Japan, including biomedical research. The published cutoff is the host submission deadline. Local applications normally close earlier.",
    metadata: {"eligibilitySummary":"International postdoctoral researchers must coordinate with an eligible Japanese host. Confirm the institutional deadline before applying."},
    evidence: [{ url: "https://www.jsps.go.jp/english/e-fellow/e-ippan/appliguidelines.html", match: "April 23, 2027" }],
    topicSlugs: topicSlugsFor("JSPS Standard Postdoctoral Fellowship — FY2027 Second Round Research fellowship at a host institution in Japan, including biomedical research. The published cutoff is the host submission deadline. Local applications normally close earlier."),
  },
  {
    sourceRecordId: "fwf-clinical-research",
    title: "FWF Clinical Research Programme",
    type: "GRANT",
    sourceUrl: "https://www.fwf.ac.at/en/funding/portfolio/projects/clinical-research",
    deadline: "Rolling",
    countryCode: "AT",
    organization: {"name":"Austrian Science Fund","type":"FOUNDATION","website":"https://www.fwf.ac.at"},
    description: "Independent clinical research on questions of direct importance to patients. Applications are accepted on a rolling basis.",
    metadata: {"eligibilitySummary":"Qualified researchers working at or in collaboration with an Austrian clinic. Only non-commercial research is eligible."},
    evidence: [{ url: "https://www.fwf.ac.at/en/funding/portfolio/projects/clinical-research", match: "Rolling submissions using the online application portal" }],
    topicSlugs: topicSlugsFor("FWF Clinical Research Programme Independent clinical research on questions of direct importance to patients. Applications are accepted on a rolling basis."),
  },
  {
    sourceRecordId: "academy-professorships-round-16",
    title: "Academy of Medical Sciences Professorships",
    type: "GRANT",
    sourceUrl: academy + "/professorships",
    reviewedOn: "2026-11-26",
    deadline: "2027-01-06T16:00:00Z",
    opens: "2026-10-14T00:00:00Z",
    countryCode: "GB",
    organization: { name: "The Academy of Medical Sciences", type: "FOUNDATION", website: "https://acmedsci.ac.uk" },
    description: "Research funding for biomedical and healthcare researchers taking up a full professorship in the UK after working abroad.",
    topicSlugs: topicSlugsFor("biomedical sciences, healthcare research"),
    metadata: { awardMax: 500000, awardCurrency: "GBP", eligibilitySummary: "Applicants must have recently taken up, accepted or been offered a full professorship at a UK higher education institution and have moved or plan to move to the UK." },
  },
  {
    sourceRecordId: "academy-cross-sector-2027",
    title: "Academy of Medical Sciences Cross-sector Experience Awards",
    type: "GRANT",
    sourceUrl: academy + "/cross-sector-experience-awards",
    reviewedOn: "2026-11-26",
    deadline: "2027-02-12T16:00:00Z",
    opens: "2026-10-29T00:00:00Z",
    countryCode: "GB",
    organization: { name: "The Academy of Medical Sciences", type: "FOUNDATION", website: "https://acmedsci.ac.uk" },
    description: "Supports three to twelve months of work in another sector for people whose work improves human health.",
    topicSlugs: topicSlugsFor("biomedical research, healthcare innovation and public health"),
    metadata: { awardMax: 100000, awardCurrency: "GBP", eligibilitySummary: "Eligible applicants must have a contract extending beyond the grant and be able to dedicate at least half their working time. Undergraduate applicants are ineligible." },
  },
  {
    sourceRecordId: "nihr-prevention-impact-2026-12",
    title: "NIHR Three Schools Prevention Programme Impact Accelerator Awards",
    type: "GRANT",
    sourceUrl: nihr + "/impact-accelerator-awards/",
    reviewedOn: "2026-11-26",
    deadline: "2026-12-18T12:00:00Z",
    countryCode: "GB",
    organization: { name: "National Institute for Health and Care Research", type: "FOUNDATION", website: "https://www.nihr.ac.uk" },
    description: "Supports work that expands the impact of existing prevention research, including dissemination and engagement with research users.",
    topicSlugs: topicSlugsFor("public health, prevention research"),
    metadata: { status: "open", eligibilitySummary: "Applicants need an existing project funded by the NIHR Three Research Schools Prevention research programme." },
  },
  {
    sourceRecordId: "barts-advancing-healthcare-large-2027-02",
    title: "Barts Charity Advancing Healthcare Large Grants",
    type: "GRANT",
    sourceUrl: barts + "/funding/advancing-healthcare-large-grants/",
    evidence: [{ url: barts + "/funding/advancing-healthcare-large-grants/", match: "18 February 2027" }],
    deadline: "2027-02-18T17:00:00Z",
    countryCode: "GB",
    organization: { name: "Barts Charity", type: "FOUNDATION", website: barts },
    description: "Funds healthcare improvement pilots at Barts Health. The published range is over £75,000 and up to £550,000. Scientific and clinical research projects use the charity's separate research schemes.",
    topicSlugs: topicSlugsFor("healthcare delivery, medical technology and public health"),
    metadata: { awardMin: 75000, awardMax: 550000, awardCurrency: "GBP", eligibilitySummary: "Lead applicants must be employed by Barts Health NHS Trust for the duration of the proposed work." },
  },
  {
    ...taiwanScholarship,
    sourceRecordId: "kmu-international-masters-2027",
    title: "KMU International Student Scholarship · Master’s",
    type: "MASTERS_SCHOLARSHIP",
    description: "Kaohsiung Medical University's scholarship for prospective international master's students. Applications for the award accompany the admission application.",
    metadata: { degreeFunding: true, awardMin: 70000, awardMax: 140000, awardCurrency: "TWD", eligibilitySummary: "Prospective international master's students. KMU lists Type B (NT$80,000–140,000) and Type C (NT$70,000–80,000) annual support." },
  },
  {
    ...taiwanScholarship,
    sourceRecordId: "kmu-international-phd-2027",
    title: "KMU International Student Scholarship · PhD",
    type: "PHD_SCHOLARSHIP",
    description: "Kaohsiung Medical University's scholarship for prospective international PhD students. Applications for the award accompany the admission application.",
    metadata: { degreeFunding: true, awardMax: 260000, awardCurrency: "TWD", eligibilitySummary: "Prospective international PhD students. Standard award tiers and department-specific support have different terms." },
  },
];

export const verifiedPublisherRoundsSource: OpportunitySourceConnector = {
  id: "verified-publisher-rounds",
  kind: "grants",
  source: { name: "Verified publisher funding rounds", type: "FUNDER", verified: true },
  homepage: academy,
  description: "Dated funding rounds from sponsor websites. Some calls are checked automatically; others have a recorded editorial review date.",
  completeSnapshot: false,
  intervalMinutes: 360,
  isEnabled: () => true,
  async collect({ fetch, now, markPartial }) {
    const robots = new Map<string, Promise<string | null>>();
    const checkedPages = new Map<string, Promise<boolean>>();
    const current = rounds.filter(round => round.deadline === "Rolling" || Date.parse(round.deadline) + (round.deadline.length === 10 ? 86400000 : 0) >= now.getTime());
    const checked = await mapWithConcurrency(current, 2, async ({ evidence = [], opens, reviewedOn, ...record }) => {
      for (const entry of evidence) {
        const key = JSON.stringify(entry);
        const check = checkedPages.get(key) ?? programmePagePublished(fetch, entry, robots);
        checkedPages.set(key, check);
        if (!await check) return null;
      }
      return {
        ...record,
        applicationUrl: record.applicationUrl ?? record.sourceUrl,
        metadata: {
          ...record.metadata,
          ...(reviewedOn ? { sourceReviewedOn: reviewedOn, sourceVerification: "editorial" } : {}),
          ...(opens ? { openingDate: opens.slice(0, 10), status: now.getTime() < Date.parse(opens) ? "forthcoming" : "open" } : {}),
        },
      };
    });
    if (checked.includes(null)) markPartial?.();
    return checked.filter((record): record is NonNullable<typeof record> => record !== null);
  },
};
