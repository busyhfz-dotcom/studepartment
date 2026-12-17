import { getDb } from "@studepartment/db";
import { seedCancerResearchCenters } from "@studepartment/db/seed-cancer-centers";

export async function refreshCancerDirectory() {
  const result = await seedCancerResearchCenters(getDb());
  console.info(`[directory] Checked ${result.organizations} cancer research organizations and ${result.laboratories} laboratories.`);
}
