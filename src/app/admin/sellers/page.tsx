import type { Metadata } from "next";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { listAdminSellers } from "@/lib/admin";
import { normalizePagination } from "@/lib/http";
import { formatDate } from "@/lib/format";
import { setSellerActiveAction } from "@/app/actions/admin";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Sellers" };

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function AdminSellersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.sellersManage);
  const params = await searchParams;
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "15",
  });
  const q = single(params.q);
  const status = single(params.status);

  const result = await listAdminSellers({
    page,
    pageSize,
    q: q || undefined,
    status: status || undefined,
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sellers"
        description="Activate store applications and suspend stores when needed."
      />

      <Card className="p-4">
        <form className="flex flex-wrap items-end gap-3" action="/admin/sellers">
          <div className="min-w-48 flex-1">
            <label htmlFor="q" className="mb-1 block text-xs font-medium text-slate-600">
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Store, owner or email"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="status" className="mb-1 block text-xs font-medium text-slate-600">
              Status
            </label>
            <select id="status" name="status" defaultValue={status} className={inputClass}>
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="active">Active</option>
            </select>
          </div>
          <button type="submit" className={buttonClass("secondary", "md")}>
            Filter
          </button>
        </form>
      </Card>

      {result.items.length === 0 ? (
        <EmptyState title="No sellers found" />
      ) : (
        <>
          <div className="space-y-3">
            {result.items.map((seller) => (
              <Card key={seller.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{seller.storeName}</p>
                      <Badge
                        tone={
                          seller.isActive
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : "bg-amber-50 text-amber-700 ring-amber-200"
                        }
                      >
                        {seller.isActive ? "Active" : "Pending"}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      {seller.ownerName} · {seller.ownerEmail} ·{" "}
                      {seller.whatsappNumber}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {seller.productCount} product(s) · {seller.orderCount} seller
                      order(s) · applied {formatDate(seller.createdAt)}
                    </p>
                  </div>
                  <form action={setSellerActiveAction}>
                    <input type="hidden" name="sellerId" value={seller.id} />
                    <input
                      type="hidden"
                      name="active"
                      value={seller.isActive ? "false" : "true"}
                    />
                    <button
                      type="submit"
                      className={buttonClass(
                        seller.isActive ? "danger" : "primary",
                        "sm",
                      )}
                    >
                      {seller.isActive ? "Deactivate" : "Activate store"}
                    </button>
                  </form>
                </div>
              </Card>
            ))}
          </div>
          <Pagination
            basePath="/admin/sellers"
            searchParams={params}
            pagination={result.pagination}
          />
        </>
      )}
    </div>
  );
}
