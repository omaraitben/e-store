import type { Metadata } from "next";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { listAuditLogs } from "@/lib/admin";
import { normalizePagination } from "@/lib/http";
import { formatDateTime } from "@/lib/format";
import {
  Card,
  EmptyState,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Audit log" };

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.auditLogsView);
  const params = await searchParams;
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "25",
  });
  const q = single(params.q);
  const result = await listAuditLogs({ page, pageSize, q: q || undefined });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit log"
        description="Sensitive operations recorded by admins, sellers and moderators."
      />

      <Card className="p-4">
        <form className="flex flex-wrap items-end gap-3" action="/admin/audit">
          <div className="min-w-48 flex-1">
            <label htmlFor="q" className="mb-1 block text-xs font-medium text-slate-600">
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Action or entity type"
              className={inputClass}
            />
          </div>
          <button type="submit" className={buttonClass("secondary", "md")}>
            Filter
          </button>
        </form>
      </Card>

      {result.items.length === 0 ? (
        <EmptyState title="No audit entries found" />
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="divide-y divide-slate-100">
              {result.items.map((entry) => (
                <div key={entry.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-xs font-semibold text-slate-900">
                      {entry.action}
                    </p>
                    <span className="text-xs text-slate-500">
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {entry.entityType}
                    {entry.entityId ? ` · ${entry.entityId}` : ""} ·{" "}
                    {entry.userName ?? "system"}
                    {entry.userEmail ? ` (${entry.userEmail})` : ""}
                  </p>
                </div>
              ))}
            </div>
          </Card>
          <Pagination
            basePath="/admin/audit"
            searchParams={params}
            pagination={result.pagination}
          />
        </>
      )}
    </div>
  );
}
