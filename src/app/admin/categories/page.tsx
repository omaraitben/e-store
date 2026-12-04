import type { Metadata } from "next";
import Link from "next/link";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { listCategoriesWithCounts } from "@/lib/catalog";
import { deleteCategoryAction, saveCategoryAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import {
  Card,
  Field,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await requirePermission(PERMISSIONS.categoriesManage);
  const { edit } = await searchParams;
  const categories = await listCategoriesWithCounts();
  const editing = edit ? categories.find((category) => category.id === edit) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Categories"
        description="Organize the catalog and keep category names tidy."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden">
          <div className="divide-y divide-slate-100">
            {categories.map((category) => (
              <div
                key={category.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {category.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    /{category.slug} · {category.productCount} product(s)
                  </p>
                  {category.description ? (
                    <p className="mt-0.5 text-xs text-slate-500">
                      {category.description}
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center gap-1">
                  <Link
                    href={`/admin/categories?edit=${category.id}`}
                    className="rounded-md px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50"
                  >
                    Edit
                  </Link>
                  <form action={deleteCategoryAction}>
                    <input type="hidden" name="categoryId" value={category.id} />
                    <button
                      type="submit"
                      className="rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            ))}
            {categories.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                No categories yet.
              </p>
            ) : null}
          </div>
        </Card>

        <Card className="h-fit p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {editing ? "Edit category" : "New category"}
            </h2>
            {editing ? (
              <Link
                href="/admin/categories"
                className="text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                Cancel
              </Link>
            ) : null}
          </div>
          <ActionForm action={saveCategoryAction} className="mt-4">
            {editing ? (
              <input type="hidden" name="categoryId" value={editing.id} />
            ) : null}
            <Field label="Name" htmlFor="name">
              <input
                id="name"
                name="name"
                required
                defaultValue={editing?.name ?? ""}
                className={inputClass}
              />
            </Field>
            <Field label="Description" htmlFor="description">
              <textarea
                id="description"
                name="description"
                rows={3}
                defaultValue={editing?.description ?? ""}
                className={inputClass}
              />
            </Field>
            <Field label="Parent category" htmlFor="parentId">
              <select
                id="parentId"
                name="parentId"
                defaultValue={editing?.parentId ?? ""}
                className={inputClass}
              >
                <option value="">None (top level)</option>
                {categories
                  .filter((category) => category.id !== editing?.id)
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </select>
            </Field>
            <SubmitButton>{editing ? "Save category" : "Create category"}</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
