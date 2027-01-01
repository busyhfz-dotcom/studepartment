-- Preserve saved records and the original listings. Retire only confirmed aliases
-- from this batch, and only when the corresponding active original exists.
WITH aliases(key, title, original) AS (VALUES
  ('web27-broad-bd413ddd805046', 'Doctoral Personnel Awards in women’s heart and brain health', 'https://braincanada.ca/files/wpa-phd-competition-guidelines-en.pdf'),
  ('web27-broad-a40b7799140cef', 'Department of Surgery and Cancer postgraduate scholarships', 'https://www.imperial.ac.uk/medicine/study/postgraduate/fees-and-funding/masters/'),
  ('web27-broad-80719734b84f98', 'UPMC Competitive Medical Research Fund new investigator grant', 'https://www.oorhs.pitt.edu/research-funding/competitive-medical-research-fund-grant-application')
)
UPDATE "Opportunity" AS duplicate
SET status = 'CLOSED'
FROM aliases
WHERE duplicate."sourceRecordId" = aliases.key
  AND duplicate.title = aliases.title
  AND duplicate.status = 'ACTIVE'
  AND EXISTS (
    SELECT 1 FROM "Opportunity" existing
    WHERE existing."sourceUrl" = aliases.original
      AND existing.status = 'ACTIVE'
      AND existing.type = duplicate.type
      AND existing.id <> duplicate.id
  );

UPDATE "OpportunitySourceRun" SET status = 'pending'
WHERE "sourceId" = 'international-reviewed-scholarships'
  AND ("leaseUntil" IS NULL OR "leaseUntil" <= CURRENT_TIMESTAMP);
