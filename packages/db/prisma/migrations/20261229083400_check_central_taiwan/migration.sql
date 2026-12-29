INSERT INTO "OpportunitySourceRun" ("sourceId", status) VALUES ('academia-sinica-central','pending') ON CONFLICT ("sourceId") DO NOTHING;
