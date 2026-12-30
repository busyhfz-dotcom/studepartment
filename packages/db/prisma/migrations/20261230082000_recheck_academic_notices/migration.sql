-- Queue only revised catalogues. Never preempt an active lease.
UPDATE "OpportunitySourceRun" SET status = 'pending'
WHERE "sourceId" IN ('international-reviewed-grants', 'international-reviewed-scholarships', 'university-degree-funding')
  AND ("leaseUntil" IS NULL OR "leaseUntil" <= CURRENT_TIMESTAMP);
