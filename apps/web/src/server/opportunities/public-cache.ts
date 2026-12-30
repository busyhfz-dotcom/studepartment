const lifetimeMs = 45_000;

// The collector and Next route handlers can load separate bundles in the same process.
const revision = globalThis as typeof globalThis & { opportunityDataRevision?: number };
export function invalidatePublicOpportunityCaches() {
  revision.opportunityDataRevision = (revision.opportunityDataRevision ?? 0) + 1;
}

/** Reuse recent public data and coalesce concurrent reads, with a fixed memory bound. */
export function createPublicOpportunityCache<Value>(capacity: number) {
  const entries = new Map<string, { expiresAt: number; value: Promise<Value> }>();
  let observed = revision.opportunityDataRevision;

  return function read(key: string, load: () => Promise<Value>): Promise<Value> {
    if (observed !== revision.opportunityDataRevision) {
      entries.clear();
      observed = revision.opportunityDataRevision;
    }
    const cached = entries.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.value;

    entries.delete(key);
    if (entries.size >= capacity) {
      const oldest = entries.keys().next().value;
      if (oldest !== undefined) entries.delete(oldest);
    }

    const entry = { expiresAt: Infinity, value: Promise.resolve().then(load) };
    entries.set(key, entry);
    void entry.value.then(
      () => { entry.expiresAt = Date.now() + lifetimeMs; },
      () => { if (entries.get(key) === entry) entries.delete(key); },
    );
    return entry.value;
  };
}
