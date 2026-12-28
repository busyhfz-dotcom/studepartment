-- Recheck only updated funding windows, leaving any running readers alone.
UPDATE "OpportunitySourceRun" SET status = 'pending'
WHERE "sourceId" IN ('verified-cancer-research-funding','ritsumeikan-mext-life-sciences')
  AND ("leaseUntil" IS NULL OR "leaseUntil" <= CURRENT_TIMESTAMP);
