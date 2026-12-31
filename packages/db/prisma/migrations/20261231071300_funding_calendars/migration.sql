-- Run the new calendars on the next catalogue refresh, even on a sleeping free instance.
INSERT INTO "OpportunitySourceRun" ("sourceId", status) VALUES
  ('kwf-preproposals', 'pending'), ('alz-grants', 'pending'),
  ('euraxess-research-programmes', 'pending'), ('dfg-koselleck', 'pending'),
  ('international-reviewed-grants', 'pending'), ('international-reviewed-positions', 'pending'),
  ('international-reviewed-scholarships', 'pending')
ON CONFLICT ("sourceId") DO UPDATE SET status = 'pending'
WHERE "OpportunitySourceRun"."leaseUntil" IS NULL OR "OpportunitySourceRun"."leaseUntil" <= CURRENT_TIMESTAMP;
