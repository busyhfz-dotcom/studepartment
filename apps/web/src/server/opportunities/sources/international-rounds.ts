import type { OpportunityIngestionRecord } from "../ingestion";
import { methodSlugsFor, topicSlugsFor } from "./classify";
import type { OpportunitySourceConnector } from "./types";
import { specialtyRounds } from "./specialty-rounds";
import { academicRounds } from "./academic-rounds";

export type Notice = Pick<OpportunityIngestionRecord, "sourceRecordId" | "sourceUrl" | "type" | "title"> & {
  provider: string;
  providerType?: OpportunityIngestionRecord["organization"]["type"];
  countryCode: string;
  deadline: string;
  description: string;
  website?: string;
  opens?: string;
  awardMin?: number;
  awardMax?: number;
  awardCurrency?: string;
};

// Fixed cycles only. Use separate identifiers for separately funded degree tracks.
// Fiscal limits are per award. Annual, conditional and varying rates stay in the summary.
const notices: readonly Notice[] = [
  ...academicRounds,
  ...specialtyRounds,
  {
    "sourceRecordId": "kcl-haps-165645",
    "sourceUrl": "https://www.kcl.ac.uk/jobs/165645-clinical-research-fellow",
    "title": "Clinical Research Fellow in Human and Applied Physiological Sciences",
    "type": "FELLOWSHIP",
    "provider": "King's College London",
    "countryCode": "GB",
    "deadline": "2027-01-10T23:59:00Z",
    "description": "Clinical research fellowship in applied physiology at Guy's Campus. See the person specification for clinical qualifications."
  },
  {
    "sourceRecordId": "tum-2026-00148",
    "sourceUrl": "https://jobs.tum.de/stellen/148-postdoktorandin-mwd-im-bereich-leberbiologie-und-organoid-systeme?lang=en",
    "title": "Postdoctoral Researcher in Liver Biology and Organoid Systems",
    "type": "POSTDOC",
    "provider": "Technical University of Munich",
    "countryCode": "DE",
    "deadline": "2027-01-15",
    "description": "Two-year postdoctoral appointment in liver biology using organoid models. Reference TUM-2026-00148."
  },
  {
    "sourceRecordId": "lorraine-ngere-liver-2027",
    "sourceUrl": "https://ngere.univ-lorraine.fr/en/postdoctoral-fellowship-liver-cancer-rna-metabolism/",
    "title": "Liver cancer and RNA metabolism postdoctoral fellowship – expression of interest",
    "type": "POSTDOC",
    "provider": "Université de Lorraine",
    "countryCode": "FR",
    "deadline": "2027-01-15",
    "description": "Apply to the host team by 15 January to prepare a fellowship proposal for February. The appointment depends on funding."
  },
  {
    "sourceRecordId": "aau-2026-1391",
    "sourceUrl": "https://www.vacancies.aau.dk/scientific-positions/show-vacancy/vacancyId/999636",
    "title": "Postdoc in Clinical Medicine – pain, fatigue and cognition",
    "type": "POSTDOC",
    "provider": "Aalborg University",
    "countryCode": "DK",
    "deadline": "2027-01-11",
    "description": "Clinical medicine research examining pain, fatigue, mood and cognitive function. Vacancy 2026/1391."
  },
  {
    "sourceRecordId": "au-norpod-gut-2027",
    "sourceUrl": "https://www.au.dk/om/stillinger/job/postdoctoral-fellow-in-gut-metabolism-through-the-norpod-program",
    "title": "NORPOD Postdoctoral Fellow in Gut Metabolism",
    "type": "POSTDOC",
    "provider": "Aarhus University",
    "countryCode": "DK",
    "deadline": "2027-01-31",
    "description": "Postdoctoral research in gut metabolism through the NORPOD programme. Check the programme's mobility requirements."
  },
  {
    "sourceRecordId": "polyu-hti-cdiff-2027",
    "sourceUrl": "https://www.polyu.edu.hk/hti/experience-and-opportunities/work-with-us/research-posts/",
    "title": "Research Assistant – recurrent C. difficile infection and ageing",
    "type": "RESEARCH_ASSISTANTSHIP",
    "provider": "The Hong Kong Polytechnic University",
    "countryCode": "HK",
    "deadline": "2027-01-29",
    "description": "Research on recurrent Clostridioides difficile infection in older adults. See the department's research posts for application instructions."
  },
  {
    "sourceRecordId": "cihr-spring-2027",
    "sourceUrl": "https://cihr-irsc.gc.ca/e/49051.html",
    "title": "Project Grant – Spring 2027 registration",
    "type": "GRANT",
    "provider": "Canadian Institutes of Health Research",
    "countryCode": "CA",
    "deadline": "2027-02-03T20:00:00-05:00",
    "description": "Register by 3 February at 8 pm Eastern time for the Canadian health research competition. The full proposal is due on 3 March at 8 pm Eastern time.",
    "opens": "2027-01-06"
  },
  {
    "sourceRecordId": "action-project-feb-2027",
    "sourceUrl": "https://action.org.uk/research/apply-research-grant/apply-project-grant",
    "title": "Child health research project grants – outline proposals",
    "type": "GRANT",
    "provider": "Action Medical Research",
    "countryCode": "GB",
    "deadline": "2027-02-23T17:00:00Z",
    "description": "Outline proposals for research into health conditions affecting children. Funding is available for projects lasting up to three years.",
    "awardMax": 250000,
    "awardCurrency": "GBP"
  },
  {
    "sourceRecordId": "dktk-joint-2027",
    "sourceUrl": "https://dktk.dkfz.de/forschung/joint-funding-programm/2027",
    "title": "DKTK Joint Funding Programme 2027 – translational oncology",
    "type": "GRANT",
    "provider": "German Cancer Consortium (DKTK)",
    "countryCode": "DE",
    "deadline": "2027-01-25T15:00:00+01:00",
    "description": "Short proposals for joint translational cancer research by eligible DKTK teams. Submission requires a DKFZ user ID.",
    "opens": "2026-12-10"
  },
  {
    "sourceRecordId": "fwf-brainhealth-2027",
    "sourceUrl": "https://www.fwf.ac.at/en/funding/portfolio/subject-specific-funding/european-partnership-brainhealth",
    "title": "BrainHealth JTC 2027 – multimodal stratification of brain disorders",
    "type": "GRANT",
    "provider": "Austrian Science Fund (FWF)",
    "countryCode": "AT",
    "deadline": "2027-03-09T14:00:00+01:00",
    "description": "Austrian partners in transnational neuroscience consortia must submit a joint pre-proposal by 9 March and a national FWF application by 10 March.",
    "opens": "2027-01-07"
  },
  {
    "sourceRecordId": "nnf-dsc-2027",
    "sourceUrl": "https://novonordiskfonden.dk/grant/data-science-collaborative-research-programme-2027",
    "title": "Data Science Collaborative Research Programme 2027",
    "type": "GRANT",
    "provider": "Novo Nordisk Foundation",
    "countryCode": "DK",
    "deadline": "2027-03-02T14:00:00+01:00",
    "description": "Collaborations in data science, including health research, require a Danish anchor. The maximum applies to teams of five or six partners over four to five years.",
    "opens": "2026-12-11",
    "awardMax": 40000000,
    "awardCurrency": "DKK"
  },
  {
    "sourceRecordId": "forte-start-2027",
    "sourceUrl": "https://forte.se/en/funding/funding-opportunities/starting-grants-2027",
    "title": "Starting Grants 2027 – health, working life and welfare",
    "type": "GRANT",
    "provider": "Forte",
    "countryCode": "SE",
    "deadline": "2027-03-18T14:00:00+01:00",
    "description": "Researchers early in their careers can request up to SEK 2.5 million for two years or SEK 3.75 million for three years.",
    "opens": "2027-01-21",
    "awardMax": 3750000,
    "awardCurrency": "SEK"
  },
  {
    "sourceRecordId": "forte-project-2027",
    "sourceUrl": "https://forte.se/en/funding/funding-opportunities/project-grants-2027",
    "title": "Project Grants 2027 – health, working life and welfare",
    "type": "GRANT",
    "provider": "Forte",
    "countryCode": "SE",
    "deadline": "2027-03-02T14:00:00+01:00",
    "description": "Research projects in public health, working life and welfare. The funding ceiling includes indirect costs.",
    "opens": "2027-01-07",
    "awardMax": 5000000,
    "awardCurrency": "SEK"
  },
  {
    "sourceRecordId": "frrb-iics4all-2027",
    "sourceUrl": "https://frrb.it/en/bandi/era4health-jtc-2027-2/",
    "title": "ERA4Health IICS4All 2027 – investigator-initiated clinical trials",
    "type": "GRANT",
    "provider": "Fondazione Regionale per la Ricerca Biomedica",
    "countryCode": "IT",
    "deadline": "2027-01-14T12:00:00+01:00",
    "description": "Lombardy regional health system partners in multinational phase III clinical trials must check local pre-eligibility before the consortium pre-proposal."
  },
  {
    "sourceRecordId": "nmrc-of-irg-jan-2027",
    "sourceUrl": "https://www.nmrc.sg/grants/competitive-research-grants/of-irg",
    "title": "Open Fund Individual Research Grant (OF-IRG) – January 2027",
    "type": "GRANT",
    "provider": "National Medical Research Council",
    "countryCode": "SG",
    "deadline": "2027-02-01T17:00:00+08:00",
    "description": "For eligible investigators at Singapore public institutions. Check the local employment requirement. The deadline is for director endorsement. The five-year ceiling includes indirect costs.",
    "awardMax": 1690000,
    "awardCurrency": "SGD"
  },
  {
    "sourceRecordId": "nmrc-cs-irg-jan-2027",
    "sourceUrl": "https://www.nmrc.sg/grants/competitive-research-grants/cs-irg",
    "title": "Clinician Scientist Individual Research Grant (CS-IRG) – January 2027",
    "type": "GRANT",
    "provider": "National Medical Research Council",
    "countryCode": "SG",
    "deadline": "2027-02-01T17:00:00+08:00",
    "description": "For eligible clinician scientists at Singapore institutions. Allow time for director endorsement by the deadline. The five-year ceiling includes indirect costs.",
    "awardMax": 2028000,
    "awardCurrency": "SGD"
  },
  {
    "sourceRecordId": "amed-easia-2027",
    "sourceUrl": "https://www.amed.go.jp/en/program/03006/B_00005.html",
    "title": "e-ASIA Joint Research Program – infectious diseases and immunology",
    "type": "GRANT",
    "provider": "Japan Agency for Medical Research and Development",
    "countryCode": "JP",
    "deadline": "2027-03-31T17:00:00+09:00",
    "description": "Japanese teams must complete the AMED process and the international consortium application. The Japanese funding limit covers 36 months.",
    "awardMax": 22500000,
    "awardCurrency": "JPY"
  },
  {
    "sourceRecordId": "nrf-biomed-2027-1",
    "sourceUrl": "https://www.bioin.or.kr/board.do?bid=notice&cPage=1&cate1=all&cate2=all2&cmd=view&edate=2026%2F12%2F31&listCnt=15&num=336936&s_key=&s_str=&sdate=2024%2F12%2F02&view=",
    "title": "Bio and Medical Technology Development Programme – first 2027 call",
    "type": "GRANT",
    "provider": "National Research Foundation of Korea",
    "countryCode": "KR",
    "deadline": "2027-01-26T18:00:00+09:00",
    "description": "Biomedical technology research call. Check the Korean notice and its attachments for track-specific qualifications and institutional approval dates.",
    "opens": "2026-12-24",
    "website": "https://www.nrf.re.kr"
  },
  {
    "sourceRecordId": "kcl-trims-2027",
    "sourceUrl": "https://www.kcl.ac.uk/study/funding/funding-opportunities/translational-research-innovation-in-microbial-sciences-trims-kings-prize-doctoral-programme",
    "title": "TRIMS King's Prize Doctoral Studentships in Microbial Sciences",
    "type": "PHD_SCHOLARSHIP",
    "provider": "King's College London",
    "countryCode": "GB",
    "deadline": "2027-01-21T23:59:00Z",
    "description": "Doctoral training in translational microbial sciences. Check the funded project list and application requirements."
  },
  {
    "sourceRecordId": "imperial-life-2027",
    "sourceUrl": "https://www.imperial.ac.uk/life-sciences/postgraduate/research/phd-opportunities/department-of-life-sciences-phd-studentships/",
    "title": "Department of Life Sciences PhD Studentships",
    "type": "PHD_SCHOLARSHIP",
    "provider": "Imperial College London",
    "countryCode": "GB",
    "deadline": "2027-01-08",
    "description": "Life sciences doctoral projects with a stipend at the UKRI rate and tuition at the UK fee level. Check the fee arrangements for overseas applicants."
  },
  {
    "sourceRecordId": "vu-vufp-2027",
    "sourceUrl": "https://vu.nl/en/education/more-about/incoming-master-scholarships",
    "title": "VU Fellowship Programme (VUFP) – September 2027",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "Vrije Universiteit Amsterdam",
    "countryCode": "NL",
    "deadline": "2027-02-01T23:59:00+01:00",
    "description": "Tuition assistance for eligible students from outside the EU/EEA entering an English-taught master's programme. Check the separate degree admission deadline."
  },
  {
    "sourceRecordId": "kul-science-2027",
    "sourceUrl": "https://www.kuleuven.be/scholarships/year/2027-2028/science-leuven-scholarship/",
    "title": "Science@Leuven Master's Scholarship",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "KU Leuven",
    "countryCode": "BE",
    "deadline": "2027-02-15",
    "description": "Eligible disciplines include biology, biophysics, biochemistry and biotechnology. The allowance is up to EUR 12,000 per academic year for up to two years, with partial tuition support."
  },
  {
    "sourceRecordId": "kul-mind-2027",
    "sourceUrl": "https://www.kuleuven.be/scholarships/year/2027-2028/master-mind-scholarship",
    "title": "Master Mind Scholarship – KU Leuven nomination",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "KU Leuven",
    "countryCode": "BE",
    "deadline": "2027-01-15T23:59:00+01:00",
    "description": "Apply for university nomination to the Flemish master's scholarship. Check eligible programmes and final funding confirmation."
  },
  {
    "sourceRecordId": "kth-fees-2027",
    "sourceUrl": "https://www.kth.se/en/studies/master/medical-biotechnology/2.25746/kth-scholarship-1.72827",
    "title": "KTH Scholarship – master's tuition",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "KTH Royal Institute of Technology",
    "countryCode": "SE",
    "deadline": "2027-01-15",
    "description": "Tuition scholarship for eligible fee-paying master's applicants, including medical biotechnology. Living expenses are separate."
  },
  {
    "sourceRecordId": "uppsala-global-2027",
    "sourceUrl": "https://www.uu.se/en/study/masters-studies/scholarships/uppsala-university-scholarships",
    "title": "Uppsala University Global Scholarship",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "Uppsala University",
    "countryCode": "SE",
    "deadline": "2027-02-01",
    "description": "Tuition support for eligible applicants outside the EU, EEA and Switzerland who rank a qualifying Uppsala master's programme first.",
    "opens": "2027-01-16"
  },
  {
    "sourceRecordId": "tsinghua-smart-2027",
    "sourceUrl": "https://www.sigs.tsinghua.edu.cn/en/2026/0910/c7587a293148/page.htm",
    "title": "Tsinghua–SMART Joint PhD Programme in Biology",
    "type": "PHD_SCHOLARSHIP",
    "provider": "Tsinghua University",
    "countryCode": "CN",
    "deadline": "2027-05-15T17:00:00+08:00",
    "description": "Eligible international biology doctoral applicants can receive tuition coverage of RMB 40,000 per year and a living stipend."
  },
  {
    "sourceRecordId": "tmu-icdf-2027",
    "sourceUrl": "https://cphn.tmu.edu.tw/en/%E3%80%90announcement%E3%80%91admissions-for-international-students-2027-2028-academic-year/",
    "title": "TaiwanICDF PhD Scholarship in Global Health and Health Security",
    "type": "PHD_SCHOLARSHIP",
    "provider": "Taipei Medical University",
    "countryCode": "TW",
    "deadline": "2027-03-15",
    "description": "Use the fall TaiwanICDF application route for this doctoral programme. Check the sponsor's eligible country list. Ordinary admissions follow a different timetable.",
    "opens": "2026-11-02"
  },
  {
    "sourceRecordId": "zonmw-ohamr-2027",
    "sourceUrl": "https://www.zonmw.nl/en/subsidy/eup-ohamr-joint-transnational-call-2027-understand-model-and-stop-amr-transmission",
    "title": "One Health antimicrobial resistance – OHAMR JTC 2027",
    "type": "GRANT",
    "provider": "ZonMw",
    "countryCode": "NL",
    "deadline": "2027-02-01T13:00:00+01:00",
    "description": "Eligible Dutch research organisations may join international consortia. Dutch partners share a ceiling of EUR 350,000 for topic 1 or EUR 400,000 for topic 3.",
    "awardMax": 400000,
    "awardCurrency": "EUR"
  },
  {
    "sourceRecordId": "fwf-cgt4pm-2027",
    "sourceUrl": "https://www.fwf.ac.at/en/funding/portfolio/subject-specific-funding/european-partnership-permed",
    "title": "EP PerMed – cell and gene therapy for personalised medicine",
    "type": "GRANT",
    "provider": "Austrian Science Fund (FWF)",
    "countryCode": "AT",
    "deadline": "2027-01-20T14:00:00+01:00",
    "description": "Austrian consortium partners must also submit a national pre-proposal by 21 January. All disease areas are eligible.",
    "opens": "2026-11-04"
  },
  {
    "sourceRecordId": "minerva-excellence-2027",
    "sourceUrl": "https://minervastiftelsen.fi/en/prizes-and-grants/minerva-foundation-medical-research-excellence-grants/",
    "title": "Medical Research Excellence Grants 2027",
    "type": "GRANT",
    "provider": "Minerva Foundation",
    "countryCode": "FI",
    "deadline": "2027-02-28",
    "description": "Established biomedical investigators with research in or linked to the Helsinki metropolitan area. Annual support ranges from EUR 100,000 to EUR 200,000 for two to three years.",
    "opens": "2027-02-01"
  },
  {
    "sourceRecordId": "johansson-cancer-2027",
    "sourceUrl": "https://www.ktjs.fi/english/grants/",
    "title": "Cancer Research Grants 2027",
    "type": "GRANT",
    "provider": "Kirsti and Tor Johansson’s Heart and Cancer Foundation",
    "countryCode": "FI",
    "deadline": "2027-10-15",
    "description": "Supports Finnish cancer research, including eligible work carried out abroad. The heart disease research round has a different timetable.",
    "opens": "2027-09-15"
  },
  {
    "sourceRecordId": "unibas-antiresist-2027",
    "sourceUrl": "https://jobs.unibas.ch/offene-stellen/nccr-antiresist-2027-call-research-fellowship-for-clinicians/5ccba9b9-726b-450e-960a-7b45a1bd1338",
    "title": "NCCR AntiResist Research Fellowship for Clinicians",
    "type": "FELLOWSHIP",
    "provider": "University of Basel",
    "countryCode": "CH",
    "deadline": "2027-01-15",
    "description": "International clinicians can combine research on infectious diseases and antibiotic resistance with clinical practice in a participating Swiss laboratory."
  },
  {
    "sourceRecordId": "calgary-md-2027",
    "sourceUrl": "https://cumming.ucalgary.ca/mdprogram/financial-aid/bursaries-loans/bursaries",
    "title": "Cumming School of Medicine MD Bursaries",
    "type": "MD_SCHOLARSHIP",
    "provider": "University of Calgary",
    "countryCode": "CA",
    "deadline": "2027-08-10",
    "description": "One application for bursaries for enrolled MD students through myUofC. The annual 10 August deadline applies to medicine bursaries. Elective awards have a separate deadline.",
    "awardMax": 8000,
    "awardCurrency": "CAD",
    "awardMin": 400
  },
  {
    "sourceRecordId": "wake-md-2027",
    "sourceUrl": "https://school.wakehealth.edu/education-and-training/md-program/costs-and-financial-aid",
    "title": "Dean's Medical Excellence Scholarship",
    "type": "MD_SCHOLARSHIP",
    "provider": "Wake Forest University School of Medicine",
    "countryCode": "US",
    "deadline": "2027-03-15",
    "description": "Need-based MD scholarship for the 2027–28 academic year. Check FAFSA and CSS Profile requirements.",
    "opens": "2026-10-01"
  },
  {
    "sourceRecordId": "hebei-cgs-masters-2027",
    "sourceUrl": "https://iec.hebmu.edu.cn/a/2026/12/01/301091BDA2C64AA2B5A88E8A8C334675.html",
    "title": "Hebei Medical University – Chinese Government Scholarship, master's track",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "Hebei Medical University",
    "countryCode": "CN",
    "deadline": "2027-02-20",
    "description": "Medical sciences funding for international applicants with a bachelor's degree or equivalent, generally under 35. Living allowance of RMB 3,000 per month. Check the programme and language requirements."
  },
  {
    "sourceRecordId": "hebei-cgs-phd-2027",
    "sourceUrl": "https://iec.hebmu.edu.cn/a/2026/12/01/301091BDA2C64AA2B5A88E8A8C334675.html",
    "title": "Hebei Medical University – Chinese Government Scholarship, doctoral track",
    "type": "PHD_SCHOLARSHIP",
    "provider": "Hebei Medical University",
    "countryCode": "CN",
    "deadline": "2027-02-20",
    "description": "Medical sciences funding for international applicants with a master's degree or equivalent, generally under 40. Living allowance of RMB 3,500 per month. Check the programme and language requirements."
  },
  {
    "sourceRecordId": "fujian-cgs-masters-2027",
    "sourceUrl": "https://oec.fjmu.edu.cn/en/2026/1130/c4070a222253/page.htm",
    "title": "Fujian Medical University – Chinese Government Scholarship, master's track",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "Fujian Medical University",
    "countryCode": "CN",
    "deadline": "2027-01-31",
    "description": "Medical sciences funding for international applicants with a bachelor's degree or equivalent, generally under 35. Check Type B graduate programme requirements and language criteria.",
    "opens": "2026-11-30"
  },
  {
    "sourceRecordId": "fujian-cgs-phd-2027",
    "sourceUrl": "https://oec.fjmu.edu.cn/en/2026/1130/c4070a222253/page.htm",
    "title": "Fujian Medical University – Chinese Government Scholarship, doctoral track",
    "type": "PHD_SCHOLARSHIP",
    "provider": "Fujian Medical University",
    "countryCode": "CN",
    "deadline": "2027-01-31",
    "description": "Medical sciences funding for international applicants with a master's degree or equivalent, generally under 40. Check Type B graduate programme requirements and language criteria.",
    "opens": "2026-11-30"
  },
  {
    "sourceRecordId": "nihr-2026-529",
    "sourceUrl": "https://www.dementiaresearcher.nihr.ac.uk/funding/nihr-health-and-social-care-delivery-research-hsdr-researcher-led-2027/",
    "title": "Health and Social Care Delivery Research – researcher-led call 2026/529",
    "type": "GRANT",
    "provider": "National Institute for Health and Care Research",
    "countryCode": "GB",
    "deadline": "2027-01-20T13:00:00Z",
    "description": "Submit an outline for a defined project on the delivery of health or social care. The call excludes ongoing work and broad programmes. Full applications are by invitation.",
    "opens": "2026-10-13",
    "website": "https://www.nihr.ac.uk"
  },
  {
    "sourceRecordId": "nihr-2026-544",
    "sourceUrl": "https://www.dementiaresearcher.nihr.ac.uk/funding/nihr-phr-rural-disadvantaged-communities/",
    "title": "Public Health Research – disadvantaged rural communities, 2026/544",
    "type": "GRANT",
    "provider": "National Institute for Health and Care Research",
    "countryCode": "GB",
    "deadline": "2027-04-20T13:00:00+01:00",
    "description": "Outline proposals on interventions to improve public health in disadvantaged rural communities. Only shortlisted teams proceed to the full application stage.",
    "opens": "2026-11-17",
    "website": "https://www.nihr.ac.uk"
  },
  {
    "sourceRecordId": "pepr-cellid-2027",
    "sourceUrl": "https://www.pepr-cell-id.fr/fr/appel-a-doctorants-2027/",
    "title": "Cell-ID International MD-PhD and PhD Call – cell identity and cancer prevention",
    "type": "PHD_SCHOLARSHIP",
    "provider": "PEPR Cell-ID",
    "countryCode": "FR",
    "deadline": "2027-02-10T18:00:00+01:00",
    "description": "Apply in English to up to three paired laboratories. Candidates must hold, or expect to complete, a relevant master's degree or equivalent. Check the programme's doctoral employment terms.",
    "providerType": "RESEARCH_INSTITUTE"
  },
  {
    "sourceRecordId": "fnrs-sd-2027",
    "sourceUrl": "https://www.frs-fnrs.be/en/fundings/clinical-master-specialist-applicant-phd-2027-sd-specialiste-doctorante",
    "title": "Clinical Master Specialist Applicant – part-time PhD fellowship (SD)",
    "type": "PHD_SCHOLARSHIP",
    "provider": "F.R.S.-FNRS",
    "countryCode": "BE",
    "deadline": "2027-02-16T14:00:00+01:00",
    "description": "For medical specialists pursuing a doctorate alongside part-time hospital practice. Check Belgian specialist recognition requirements and arrange supervision at an eligible French Community university.",
    "opens": "2026-12-08",
    "providerType": "FOUNDATION"
  },
  {
    "sourceRecordId": "utoronto-malkin-2027",
    "sourceUrl": "https://ims.utoronto.ca/sites/default/files/inline-files/2027-28%20Dr%20Dina%20Gordon%20Malkin%20QEII-GSST%20Award%20Announcement_1.pdf",
    "title": "Dr. Dina Gordon Malkin QEII-GSST Award – MSc or PhD in haematology and oncology",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "University of Toronto",
    "countryCode": "CA",
    "deadline": "2027-02-12T23:59:00-05:00",
    "description": "One shared award for full-time thesis students researching both blood disorders and cancer with a Temerty Faculty of Medicine supervisor. Canadian citizens, permanent residents and protected persons may apply. Clinician and surgical scientist trainees are excluded. CAD 5,000 per term for two or three terms.",
    "awardMin": 10000,
    "awardMax": 15000,
    "awardCurrency": "CAD"
  },
  {
    "sourceRecordId": "taiwanicdf-nycu-msc-2027",
    "sourceUrl": "https://ws.moe.edu.tw/Download.ashx?icon=..pdf&n=UHJvZ3JhbXMgQXZhaWxhYmxlIGZvciBBcHBsaWNhdGlvbiBpbiAyMDI3LnBkZg%3D%3D&u=LzAwMS9VcGxvYWQvNDQvcmVsZmlsZS85MTI1LzEwODE1MS8zMDBhNzM2MS0yNWQ0LTQ3YjEtOTQ4NS04ZDBkZGYyNmU4YjEucGRm",
    "title": "TaiwanICDF Scholarship – International Health MSc",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "National Yang Ming Chiao Tung University",
    "countryCode": "TW",
    "deadline": "2027-03-15",
    "description": "The 2027 programme directory lists a 15 March university deadline in Taiwan. Check TaiwanICDF nationality requirements and complete the university and scholarship applications for International Health MSc.",
    "website": "https://www.nycu.edu.tw"
  },
  {
    "sourceRecordId": "taiwanicdf-nycu-phd-2027",
    "sourceUrl": "https://ws.moe.edu.tw/Download.ashx?icon=..pdf&n=UHJvZ3JhbXMgQXZhaWxhYmxlIGZvciBBcHBsaWNhdGlvbiBpbiAyMDI3LnBkZg%3D%3D&u=LzAwMS9VcGxvYWQvNDQvcmVsZmlsZS85MTI1LzEwODE1MS8zMDBhNzM2MS0yNWQ0LTQ3YjEtOTQ4NS04ZDBkZGYyNmU4YjEucGRm",
    "title": "TaiwanICDF Scholarship – International Health PhD",
    "type": "PHD_SCHOLARSHIP",
    "provider": "National Yang Ming Chiao Tung University",
    "countryCode": "TW",
    "deadline": "2027-03-15",
    "description": "The 2027 programme directory lists a 15 March university deadline in Taiwan. Check TaiwanICDF nationality requirements and complete the university and scholarship applications for International Health PhD.",
    "website": "https://www.nycu.edu.tw"
  },
  {
    "sourceRecordId": "taiwanicdf-tmu-hca-2027",
    "sourceUrl": "https://ws.moe.edu.tw/Download.ashx?icon=..pdf&n=UHJvZ3JhbXMgQXZhaWxhYmxlIGZvciBBcHBsaWNhdGlvbiBpbiAyMDI3LnBkZg%3D%3D&u=LzAwMS9VcGxvYWQvNDQvcmVsZmlsZS85MTI1LzEwODE1MS8zMDBhNzM2MS0yNWQ0LTQ3YjEtOTQ4NS04ZDBkZGYyNmU4YjEucGRm",
    "title": "TaiwanICDF Scholarship – International Master's in Health Care Administration",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "Taipei Medical University",
    "countryCode": "TW",
    "deadline": "2027-03-15",
    "description": "The 2027 programme directory lists a 15 March university deadline in Taiwan. Check TaiwanICDF nationality requirements and complete the university and scholarship applications for International Master's in Health Care Administration.",
    "website": "https://www.tmu.edu.tw"
  },
  {
    "sourceRecordId": "taiwanicdf-tmu-pharmacy-2027",
    "sourceUrl": "https://ws.moe.edu.tw/Download.ashx?icon=..pdf&n=UHJvZ3JhbXMgQXZhaWxhYmxlIGZvciBBcHBsaWNhdGlvbiBpbiAyMDI3LnBkZg%3D%3D&u=LzAwMS9VcGxvYWQvNDQvcmVsZmlsZS85MTI1LzEwODE1MS8zMDBhNzM2MS0yNWQ0LTQ3YjEtOTQ4NS04ZDBkZGYyNmU4YjEucGRm",
    "title": "TaiwanICDF Scholarship – Master's in Pharmacy",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "Taipei Medical University",
    "countryCode": "TW",
    "deadline": "2027-03-15",
    "description": "The 2027 programme directory lists a 15 March university deadline in Taiwan. Check TaiwanICDF nationality requirements and complete the university and scholarship applications for Master's in Pharmacy.",
    "website": "https://www.tmu.edu.tw"
  },
  {
    "sourceRecordId": "sjtu-cgs-msc-2027",
    "sourceUrl": "https://en.sjtu.edu.cn/storage/global/web/en/page/2026/11/f2830988fdb38ed66ce9516bdded3814.pdf",
    "title": "Chinese Government Scholarship – master's track at SJTU",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "Shanghai Jiao Tong University",
    "countryCode": "CN",
    "deadline": "2027-02-15",
    "description": "Final deadline for the Chinese Government Scholarship through the university. Choose one application channel. International applicants in medicine, biomedical engineering, pharmacy and biotechnology should check supervision requirements with their school.",
    "opens": "2026-11-05"
  },
  {
    "sourceRecordId": "sjtu-shanghai-msc-2027",
    "sourceUrl": "https://en.sjtu.edu.cn/storage/global/web/en/page/2026/11/f2830988fdb38ed66ce9516bdded3814.pdf",
    "title": "Shanghai Government and SJTU Scholarships – master's track at SJTU",
    "type": "MASTERS_SCHOLARSHIP",
    "provider": "Shanghai Jiao Tong University",
    "countryCode": "CN",
    "deadline": "2027-03-31",
    "description": "Shanghai municipal and university funding deadline. Awards cannot be combined with other scholarships. International applicants in medicine, biomedical engineering, pharmacy and biotechnology should check supervision requirements with their school.",
    "opens": "2026-11-05"
  },
  {
    "sourceRecordId": "sjtu-cgs-phd-2027",
    "sourceUrl": "https://en.sjtu.edu.cn/storage/global/web/en/page/2026/11/f2830988fdb38ed66ce9516bdded3814.pdf",
    "title": "Chinese Government Scholarship – doctoral track at SJTU",
    "type": "PHD_SCHOLARSHIP",
    "provider": "Shanghai Jiao Tong University",
    "countryCode": "CN",
    "deadline": "2027-02-15",
    "description": "Final deadline for the Chinese Government Scholarship through the university. Choose one application channel. International applicants in medicine, biomedical engineering, pharmacy and biotechnology should check supervision requirements with their school.",
    "opens": "2026-11-05"
  },
  {
    "sourceRecordId": "sjtu-shanghai-phd-2027",
    "sourceUrl": "https://en.sjtu.edu.cn/storage/global/web/en/page/2026/11/f2830988fdb38ed66ce9516bdded3814.pdf",
    "title": "Shanghai Government and SJTU Scholarships – doctoral track at SJTU",
    "type": "PHD_SCHOLARSHIP",
    "provider": "Shanghai Jiao Tong University",
    "countryCode": "CN",
    "deadline": "2027-03-31",
    "description": "Shanghai municipal and university funding deadline. Awards cannot be combined with other scholarships. International applicants in medicine, biomedical engineering, pharmacy and biotechnology should check supervision requirements with their school.",
    "opens": "2026-11-05"
  }
];

function kindOf(notice: Notice): OpportunitySourceConnector["kind"] {
  if (notice.type === "GRANT") return "grants";
  return notice.type.endsWith("_SCHOLARSHIP") ? "scholarships" : "positions";
}

export const internationalRoundSources = (["positions", "grants", "scholarships"] as const).map((kind): OpportunitySourceConnector => {
  const group = notices.filter(row => kindOf(row) === kind);
  return {
    id: "international-reviewed-" + kind,
    kind,
    source: { type: "IMPORT", name: "International " + kind + " · reviewed notices", verified: true },
    homepage: group[0].sourceUrl,
    description: "Reviewed funding and recruitment calls. Each listing links to the original notice. The deadline check runs twice daily.",
    completeSnapshot: false,
    intervalMinutes: 720,
    isEnabled: () => true,
    async collect({ now }) {
      return group.flatMap(({ provider, providerType, website, opens, awardMin, awardMax, awardCurrency, ...record }): OpportunityIngestionRecord[] => {
        const end = record.deadline.length === 10 ? record.deadline + "T23:59:59.999Z" : record.deadline;
        if (!(Date.parse(end) >= now.getTime())) return [];
        const text = record.title + " " + record.description;
        return [{
          ...record,
          applicationUrl: record.sourceUrl,
          organization: {
            name: provider,
            type: providerType ?? (kind !== "grants" ? "UNIVERSITY" : /Consortium|Institutes of Health|Health and Care Research/.test(provider) ? "RESEARCH_INSTITUTE" : "FOUNDATION"),
            countryCode: record.countryCode,
            website: website ?? new URL(record.sourceUrl).origin,
          },
          topicSlugs: topicSlugsFor(text),
          methodSlugs: methodSlugsFor(text),
          metadata: {
            sourceVerification: "editorial",
            sourceReviewedOn: record.sourceRecordId.startsWith("web27-") ? "2027-01-01" : /^(subject|extended)-27-/.test(record.sourceRecordId) ? "2026-12-31" : "2026-12-30",
            eligibilitySummary: record.description,
            ...(kind === "scholarships" ? { degreeFunding: true } : {}),
            ...(opens ? { openingDate: opens, status: now.getTime() < Date.parse(opens) ? "forthcoming" : "open" } : {}),
            ...(awardMax ? { awardMax, awardCurrency } : {}),
            ...(awardMin ? { awardMin } : {}),
          },
        }];
      });
    },
  };
});
