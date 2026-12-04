import Link from "next/link";

import type { Pagination } from "@/lib/http";
import { cn } from "@/lib/cn";

function buildHref(
  basePath: string,
  searchParams: Record<string, string | string[] | undefined>,
  page: number,
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "page") continue;
    if (Array.isArray(value)) {
      for (const entry of value) params.append(key, entry);
    } else if (value !== undefined) {
      params.set(key, value);
    }
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function Pagination({
  basePath,
  searchParams,
  pagination,
}: {
  basePath: string;
  searchParams: Record<string, string | string[] | undefined>;
  pagination: Pagination;
}) {
  if (pagination.totalPages <= 1) return null;

  const pages: number[] = [];
  const start = Math.max(1, pagination.page - 2);
  const end = Math.min(pagination.totalPages, pagination.page + 2);
  for (let page = start; page <= end; page += 1) pages.push(page);

  const linkClass =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50";
  const activeClass =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-lg bg-teal-700 px-3 text-sm font-semibold text-white";

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-center gap-2"
    >
      {pagination.hasPreviousPage ? (
        <Link
          className={linkClass}
          href={buildHref(basePath, searchParams, pagination.page - 1)}
          rel="prev"
        >
          Previous
        </Link>
      ) : (
        <span className={cn(linkClass, "opacity-50")}>Previous</span>
      )}

      {start > 1 ? (
        <>
          <Link className={linkClass} href={buildHref(basePath, searchParams, 1)}>
            1
          </Link>
          {start > 2 ? <span className="px-1 text-slate-400">…</span> : null}
        </>
      ) : null}

      {pages.map((page) =>
        page === pagination.page ? (
          <span key={page} aria-current="page" className={activeClass}>
            {page}
          </span>
        ) : (
          <Link
            key={page}
            className={linkClass}
            href={buildHref(basePath, searchParams, page)}
          >
            {page}
          </Link>
        ),
      )}

      {end < pagination.totalPages ? (
        <>
          {end < pagination.totalPages - 1 ? (
            <span className="px-1 text-slate-400">…</span>
          ) : null}
          <Link
            className={linkClass}
            href={buildHref(basePath, searchParams, pagination.totalPages)}
          >
            {pagination.totalPages}
          </Link>
        </>
      ) : null}

      {pagination.hasNextPage ? (
        <Link
          className={linkClass}
          href={buildHref(basePath, searchParams, pagination.page + 1)}
          rel="next"
        >
          Next
        </Link>
      ) : (
        <span className={cn(linkClass, "opacity-50")}>Next</span>
      )}
    </nav>
  );
}
