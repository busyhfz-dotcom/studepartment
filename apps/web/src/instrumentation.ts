export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { startFileCleanup } = await import("./server/files/cleanup");
    startFileCleanup();
    const { startOpportunitySync } = await import("./server/opportunities/sources/scheduler");
    startOpportunitySync();
    if (process.env.SEED_PENDING_OPPORTUNITIES_ON_START === "1") {
      // Defer this one-off import until the server can answer requests.
      setTimeout(() => {
        void import("./server/opportunities/sources/sync")
          .then(({ refreshQueuedCatalogues }) => refreshQueuedCatalogues())
          .catch(() => console.error("[opportunity-sync] Queued import failed; scheduled scan will retry"));
      }, 30_000).unref();
    }
    if (process.env.SEED_CANCER_DIRECTORY_ON_START === "1") {
      // Directory data can be refreshed once the server starts accepting requests.
      setTimeout(() => {
        void import("./server/discovery/refresh-cancer-directory")
          .then(({ refreshCancerDirectory }) => refreshCancerDirectory())
          .catch(error => console.error("[directory] Cancer research center refresh failed", error));
      }, 5000).unref();
    }
  }
}
