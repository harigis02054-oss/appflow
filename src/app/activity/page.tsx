"use client";

import { useEffect, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { EmptyState } from "@/components/ui";
import { getActivity } from "@/lib/storage/activity";
import type { ActivityEntry } from "@/lib/types";
import { Activity } from "lucide-react";

const SEVERITY_DOT: Record<ActivityEntry["severity"], string> = {
  info: "bg-blue-500",
  success: "bg-[#00C853]",
  warning: "bg-amber-500",
  danger: "bg-rose-500",
};

export default function ActivityPage() {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);

  useEffect(() => {
    setEntries(getActivity());
  }, []);

  return (
    <PageShell
      title="Immutable Audit & Activity Log"
      description="Cryptographically tracked operations, store deployments, and build events."
    >
      {entries.length === 0 ? (
        <EmptyState
          icon={<Activity className="w-8 h-8" />}
          title="No activity recorded yet"
          description="Actions like registering an app, triggering a compilation, or connecting store keys will appear here."
        />
      ) : (
        <div className="light-card divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
          {entries.map((e) => (
            <div key={e.id} className="flex items-center gap-3.5 px-6 py-4 text-[13.5px] hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
              <span className={`w-2 h-2 rounded-full shrink-0 ${SEVERITY_DOT[e.severity]}`} />
              <span className="text-slate-800 dark:text-slate-200 font-medium">{e.message}</span>
              <span className="ml-auto text-slate-400 dark:text-slate-500 mono text-[12px] font-medium shrink-0">
                {new Date(e.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </PageShell>
  );
}
