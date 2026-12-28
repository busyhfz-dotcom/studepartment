-- Only the publishers whose URLs or degree lists changed need a fresh read.
UPDATE "OpportunitySourceRun" SET status = 'pending'
WHERE "sourceId" IN ('feed-cambridge','programme-registry','university-degree-funding')
  AND ("leaseUntil" IS NULL OR "leaseUntil" <= CURRENT_TIMESTAMP);

-- This vacancy's teaching catalogue, rather than its research, mentions forensic medicine.
-- Remove only that generated association. Keep its saved links and other subjects.
DELETE FROM "OpportunityTopic" ot
USING "Opportunity" o, "ResearchTopic" t
WHERE ot."opportunityId" = o.id AND ot."topicId" = t.id
  AND t.slug = 'forensic-medicine'
  AND o."sourceUrl" = 'https://ki.varbi.com/en/what:job/jobID:1000838/'
  AND o.title = 'Cancer bioinformatician in translational lung cancer proteomics research'
  AND o.description ILIKE '%courses in pathology, oncology, and forensic medicine for medical students%';
