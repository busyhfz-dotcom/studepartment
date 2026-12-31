UPDATE "OpportunitySourceRun" SET status = 'pending'
WHERE "sourceId" IN ('international-reviewed-grants','international-reviewed-positions','international-reviewed-scholarships')
  AND ("leaseUntil" IS NULL OR "leaseUntil" <= CURRENT_TIMESTAMP);
