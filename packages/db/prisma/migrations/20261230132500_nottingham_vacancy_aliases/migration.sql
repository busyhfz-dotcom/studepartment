-- Hide only confirmed RSS aliases. Keep both database IDs and provenance.
-- If the alias has user interactions, leave it in place for manual review.
UPDATE "Opportunity" AS alias
SET status = 'CLOSED', "updatedAt" = CURRENT_TIMESTAMP
FROM "Opportunity" AS canonical
WHERE alias."sourceName" = 'University of Nottingham jobs'
  AND alias."sourceType" = 'INSTITUTIONAL_CAREERS'
  AND alias."sourceRecordId" ~ '^https://jobs\.nottingham\.ac\.uk//rss/click\.aspx\?ref=[A-Za-z0-9_-]+$'
  AND alias."sourceUrl" = alias."sourceRecordId"
  AND canonical."sourceRecordId" = replace(alias."sourceRecordId", '.uk//rss/', '.uk/rss/')
  AND canonical."sourceUrl" = canonical."sourceRecordId"
  AND canonical."sourceName" = alias."sourceName"
  AND canonical."sourceType" = alias."sourceType"
  AND canonical."organizationId" = alias."organizationId"
  AND canonical."title" = alias."title"
  AND canonical."deadline" = alias."deadline"
  AND canonical."deadline" > CURRENT_TIMESTAMP
  AND canonical.status = 'ACTIVE'
  AND alias.status IN ('ACTIVE', 'STALE')
  AND NOT EXISTS (SELECT 1 FROM "SavedOpportunity" s WHERE s."opportunityId" = alias.id)
  AND NOT EXISTS (SELECT 1 FROM "OpportunityLike" l WHERE l."opportunityId" = alias.id);
