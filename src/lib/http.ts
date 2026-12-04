import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status = 400, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    { error: { message, details: details ?? null } },
    { status },
  );
}

export function handleApiError(error: unknown) {
  if (error instanceof ApiError) {
    return jsonError(error.message, error.status, error.details);
  }
  logger.error("unhandled_api_error", {
    message: error instanceof Error ? error.message : String(error),
  });
  return jsonError("Something went wrong. Please try again.", 500);
}

export const PAGE_SIZE_DEFAULT = 20;
export const PAGE_SIZE_MAX = 60;

export type Pagination = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export function normalizePagination(input: {
  page?: string | string[] | undefined;
  pageSize?: string | string[] | undefined;
  defaultPageSize?: number;
}) {
  const rawPage = Number(Array.isArray(input.page) ? input.page[0] : input.page);
  const rawSize = Number(
    Array.isArray(input.pageSize) ? input.pageSize[0] : input.pageSize,
  );
  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
  const pageSize = Number.isFinite(rawSize) && rawSize > 0
    ? Math.min(Math.floor(rawSize), PAGE_SIZE_MAX)
    : (input.defaultPageSize ?? PAGE_SIZE_DEFAULT);
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function buildPagination(
  page: number,
  pageSize: number,
  totalItems: number,
): Pagination {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  return {
    page,
    pageSize,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}

export type ActionResult = {
  ok: boolean;
  error?: string;
  message?: string;
};

export function actionError(error: string): ActionResult {
  return { ok: false, error };
}

export function actionSuccess(message?: string): ActionResult {
  return { ok: true, message };
}
