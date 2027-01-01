UPDATE "OpportunitySourceRun" SET status = 'pending'
WHERE "sourceId" IN ('programme-registry','international-reviewed-grants','international-reviewed-positions','international-reviewed-scholarships')
  AND ("leaseUntil" IS NULL OR "leaseUntil" <= CURRENT_TIMESTAMP);
