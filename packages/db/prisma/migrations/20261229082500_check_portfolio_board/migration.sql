INSERT INTO "OpportunitySourceRun" ("sourceId", status) VALUES ('greenhouse-flagshippioneeringinc','pending') ON CONFLICT ("sourceId") DO NOTHING;
