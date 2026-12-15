import type { CSSProperties } from "react";
import { researchMethods, researchTopics } from "@studepartment/db/taxonomy";
import type { OpportunityResult } from "@/lib/api-contracts";
import { positionIllustration } from "@/lib/opportunity-illustration";
import styles from "./listing-illustration.module.css";

type Listing = Pick<OpportunityResult, "type" | "title" | "researchInterests" | "methods">;

const taxonomySlugs = new Map<string, string>([...researchTopics, ...researchMethods].map(([slug, label]) => [label, slug]));

function taxonomySlug(label: string) {
  return taxonomySlugs.get(label) ?? label;
}

export function ListingIllustration({ item, className }: { item: Listing; className?: string }) {
  const topic = positionIllustration(item.title, item.researchInterests.map(taxonomySlug), item.methods.map(taxonomySlug));
  const artwork = topic === "general" && (item.type === "grant" || item.type === "fellowship") ? "grant" : topic;

  return <span
    aria-hidden="true"
    className={className ? `${styles.artwork} ${className}` : styles.artwork}
    data-listing-illustration={artwork}
    style={{ "--listing-artwork": `url("/images/opportunities/${artwork}.svg")` } as CSSProperties}
  />;
}
