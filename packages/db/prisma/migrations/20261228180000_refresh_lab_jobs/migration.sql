INSERT INTO "OpportunitySourceRun" ("sourceId",status) VALUES
  ('employer-jobs-milan','pending'),
  ('employer-jobs-lumc11','pending'),
  ('employer-jobs-utc','pending'),
  ('employer-jobs-institutminestelecom','pending')
ON CONFLICT ("sourceId") DO NOTHING;
