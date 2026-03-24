import type { ProblemStatus } from "@/types";
import { STATUS_COLOR } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StatusChip({ status }: { status: ProblemStatus }) {
  return <span className={cn("rounded-full border px-2 py-0.5 text-xs font-semibold", STATUS_COLOR[status])}>{status}</span>;
}

