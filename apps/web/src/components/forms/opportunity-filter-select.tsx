import { subjectGroups } from "@/lib/opportunity-filters";
import type { ComponentProps } from "react";
import { ControlIcon } from "@/components/design/control-icon";
import styles from "./opportunity-filter-select.module.css";

export function SubjectOptions({ includeMethods = true }: { includeMethods?: boolean }) {
  return subjectGroups.map(group => <optgroup key={group.label} label={group.label}>
    {group.subjects.map(([id, label]) => includeMethods || id !== "machine-learning"
      ? <option key={id} value={id}>{label}</option> : null)}
  </optgroup>);
}

export function OpportunityFilterSelect({ icon, ...props }: ComponentProps<"select"> & { icon: "subject" | "role" }) {
  return <span className={styles.field} data-opportunity-filter={icon}>
    <ControlIcon name={icon} className={styles.icon} />
    <select {...props} />
  </span>;
}
