INSERT INTO "OpportunitySourceRun" ("sourceId",status) VALUES
  ('academic-board-dkfz', 'pending'),
  ('academic-board-vib', 'pending'),
  ('academic-board-oist', 'pending'),
  ('academic-board-ghent', 'pending'),
  ('academic-board-helsinki', 'pending'),
  ('academic-board-utrecht', 'pending'),
  ('feed-vgregion', 'pending'),
  ('greenhouse-adamsclinical', 'pending'),
  ('greenhouse-isomorphiclabs', 'pending'),
  ('greenhouse-billiontoone', 'pending'),
  ('greenhouse-terranabio', 'pending'),
  ('greenhouse-twistbioscience', 'pending'),
  ('greenhouse-xairatherapeutics', 'pending'),
  ('verified-publisher-rounds', 'pending'),
  ('university-degree-funding', 'pending')
ON CONFLICT ("sourceId") DO UPDATE SET status='pending'
WHERE "OpportunitySourceRun"."leaseUntil" IS NULL OR "OpportunitySourceRun"."leaseUntil" <= CURRENT_TIMESTAMP;
