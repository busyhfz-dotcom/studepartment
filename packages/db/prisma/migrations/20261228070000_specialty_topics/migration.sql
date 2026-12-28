-- Extend the shared subject vocabulary. Existing topic IDs and manually assigned tags stay intact.
INSERT INTO "ResearchTopic" ("id", "slug", "name") VALUES
('topic-forensic-medicine', 'forensic-medicine', 'Forensic medicine & pathology'),
('topic-biotechnology', 'biotechnology', 'Biotechnology'),
('topic-toxicology', 'toxicology', 'Toxicology'),
('topic-pathology', 'pathology', 'Pathology'),
('topic-virology', 'virology', 'Virology'),
('topic-stem-cells', 'stem-cells', 'Stem cells & regenerative medicine'),
('topic-biophysics', 'biophysics', 'Biophysics'),
('topic-respiratory-medicine', 'respiratory-medicine', 'Respiratory medicine'),
('topic-renal-medicine', 'renal-medicine', 'Nephrology'),
('topic-haematology', 'haematology', 'Haematology'),
('topic-gastroenterology', 'gastroenterology', 'Gastroenterology & hepatology'),
('topic-biostatistics', 'biostatistics', 'Biostatistics'),
('topic-surgery', 'surgery', 'Surgery'),
('topic-dermatology', 'dermatology', 'Dermatology'),
('topic-ophthalmology', 'ophthalmology', 'Ophthalmology'),
('topic-dentistry', 'dentistry', 'Dentistry & oral health'),
('topic-musculoskeletal', 'musculoskeletal', 'Musculoskeletal medicine'),
('topic-translational-research', 'translational-research', 'Translational research')
ON CONFLICT ("slug") DO NOTHING;

-- Include current imported records even if a publisher cannot be reached on the next poll.
WITH patterns(slug, pattern) AS (VALUES
  ('forensic-medicine', '\y(?:forensic (?:medicin\w*|patholog\w*|toxicolog\w*|genetics?|genomics?|dna|odontolog\w*|anthropolog\w*|biolog\w*|psychiatr\w*|nurs\w*|serolog\w*|science[s]?)|medico[- ]?legal|legal medicine|law medicine|forensic mental health|post[- ]mortem (?:examination|toxicology)|autops(?:y|ies)|rechtsmedizin\w*|gerichtsmedizin\w*|médecine légale|medicina legal\w*)\y'),
  ('biotechnology', '\y(?:biotech(?:nolog\w*)?|bioprocess\w*|biomanufactur\w*|biopharma\w*|synthetic biology|(?:protein|antibody|cell|enzyme) engineering|gene (?:therap\w*|editing)|cell therap\w*|biocatal\w*|biotechnologie\w*)\y'),
  ('biochemistry', '\y(?:biochem\w*|biochimi\w*|proteom\w*|metabolomi\w*|lipidomi\w*|enzym\w*|protein (?:chemistry|structure|folding|purification|engineering|biophysic\w*)|chemical biology|structural biology|molecular metabolism|mass spectrometry.based proteomics)\y'),
  ('biomedical-engineering', '\y(?:biomedic(?:al|inische) (?:engineer\w*|technik)|medical engineer\w*|biomedizintechnik|medizintechnik|medical devices?|biomaterial\w*|tissue engineer\w*|bio[- ]?engineer\w*|biosensor\w*|bioelectronics?|neural engineer\w*|biomechanic\w*|neuroprosthe\w*|prostheti\w*|surgical robot\w*|medical robotics|wearable (?:medical|health)|organ[- ]on[- ](?:a[- ])?chip|génie biomédical)\y'),
  ('toxicology', '\y(?:toxicolog\w*|toxicokinetic\w*|toxicogenomi\w*|poisoning)\y'),
  ('pathology', '\y(?:pathobiolog\w*|patholog(?:y|ies|ist\w*)|histopatholog\w*|cytopatholog\w*|ha?ematopatholog\w*)\y'),
  ('virology', '\y(?:virolog\w*|virus(?:es)?|viral|hiv|hepatitis [abc]|sars-cov-2)\y'),
  ('stem-cells', '\y(?:stem cells?|ipscs?|regenerative medicine|organoids?)\y'),
  ('biophysics', '\y(?:biophysic\w*|single[- ]molecule|cryo[- ]?em)\y'),
  ('respiratory-medicine', '\y(?:pulmon\w*|respiratory|asthma|copd|lung disease\w*)\y'),
  ('renal-medicine', '\y(?:renal|kidney|nephrolog\w*|dialysis)\y'),
  ('haematology', '\y(?:ha?ematolog\w*|leuka?emia|lymphoma|sickle cell|blood disorders?)\y'),
  ('gastroenterology', '\y(?:gastroenterolog\w*|hepatolog\w*|inflammatory bowel|crohn\w*|liver disease\w*)\y'),
  ('biostatistics', '\y(?:biostatistic\w*|medical statistics|statistical genetics)\y'),
  ('surgery', '\y(?:surg(?:ical|ery|eon\w*)|ana?esthesiolog\w*)\y'),
  ('dermatology', '\y(?:dermatolog\w*|skin disease\w*|psoriasis|eczema)\y'),
  ('ophthalmology', '\y(?:ophthalmolog\w*|glaucoma|retinal|vision science\w*)\y'),
  ('dentistry', '\y(?:dentistry|dental|oral health|periodont\w*|orthodont\w*)\y'),
  ('musculoskeletal', '\y(?:musculoskeletal|ortho(?:pae|pe)dic\w*|arthritis|osteoporosis|rheumatolog\w*)\y'),
  ('translational-research', '\y(?:translational (?:medicine|research|science)|bench[- ]to[- ]bedside)\y')
)
INSERT INTO "OpportunityTopic" ("opportunityId", "topicId")
SELECT o.id, t.id FROM "Opportunity" o
JOIN patterns p ON concat_ws(' ', o.title, o.description) ~* p.pattern
JOIN "ResearchTopic" t ON t.slug = p.slug
WHERE o.status = 'ACTIVE' AND o."sourceType" <> 'MANUAL'
ON CONFLICT ("opportunityId", "topicId") DO NOTHING;

-- Queue changed catalogues once, without forcing a full refresh or touching a live lease.
UPDATE "OpportunitySourceRun" SET status = 'pending'
WHERE "sourceId" IN ('university-degree-funding', 'programme-registry', 'university-of-basel-health-research', 'ritsumeikan-mext-life-sciences')
  AND ("leaseUntil" IS NULL OR "leaseUntil" <= CURRENT_TIMESTAMP);
