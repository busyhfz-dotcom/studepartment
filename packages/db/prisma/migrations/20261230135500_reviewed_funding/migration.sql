-- Check changed sources after release, leaving previously indexed opportunities intact.
UPDATE "OpportunitySourceRun" SET status = 'pending'
WHERE "sourceId" IN ('international-reviewed-grants', 'international-reviewed-positions',
  'international-reviewed-scholarships', 'euraxess-recent-research-jobs',
  'daad-scholarships', 'daad-phdgermany')
  AND ("leaseUntil" IS NULL OR "leaseUntil" <= CURRENT_TIMESTAMP);
