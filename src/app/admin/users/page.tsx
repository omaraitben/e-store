import type { Metadata } from "next";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { listAdminUsers } from "@/lib/admin";
import { normalizePagination } from "@/lib/http";
import { formatDate } from "@/lib/format";
import {
  assignUserRoleAction,
  removeUserRoleAction,
  toggleUserBanAction,
} from "@/app/actions/admin";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Users" };

const ROLES = ["user", "seller", "admin", "panel_admin", "board_manager"];

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.usersManage);
  const params = await searchParams;
  const { page, pageSize } = normalizePagination({
    page: single(params.page),
    pageSize: "15",
  });
  const q = single(params.q);
  const role = single(params.role);
  const status = single(params.status);

  const result = await listAdminUsers({
    page,
    pageSize,
    q: q || undefined,
    role: role || undefined,
    status: status || undefined,
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users"
        description="Search accounts, assign roles and suspend abusive users."
      />

      <Card className="p-4">
        <form className="flex flex-wrap items-end gap-3" action="/admin/users">
          <div className="min-w-48 flex-1">
            <label htmlFor="q" className="mb-1 block text-xs font-medium text-slate-600">
              Search
            </label>
            <input id="q" name="q" defaultValue={q} className={inputClass} />
          </div>
          <div>
            <label htmlFor="role" className="mb-1 block text-xs font-medium text-slate-600">
              Role
            </label>
            <select id="role" name="role" defaultValue={role} className={inputClass}>
              <option value="">Any role</option>
              {ROLES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="status" className="mb-1 block text-xs font-medium text-slate-600">
              Status
            </label>
            <select id="status" name="status" defaultValue={status} className={inputClass}>
              <option value="">Any</option>
              <option value="active">Active</option>
              <option value="banned">Banned</option>
            </select>
          </div>
          <button type="submit" className={buttonClass("secondary", "md")}>
            Filter
          </button>
        </form>
      </Card>

      {result.items.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <>
          <div className="space-y-3">
            {result.items.map((user) => (
              <Card key={user.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{user.fullName}</p>
                      {user.isBanned ? (
                        <Badge tone="bg-rose-50 text-rose-700 ring-rose-200">Banned</Badge>
                      ) : (
                        <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-200">
                          Active
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      @{user.username} · {user.email} · joined {formatDate(user.createdAt)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {user.roles.length === 0 ? (
                        <span className="text-xs text-slate-400">No roles</span>
                      ) : (
                        user.roles.map((roleName) => (
                          <Badge key={roleName} tone="bg-slate-100 text-slate-700 ring-slate-200">
                            {roleName}
                          </Badge>
                        ))
                      )}
                    </div>
                  </div>
                  <form action={toggleUserBanAction}>
                    <input type="hidden" name="userId" value={user.id} />
                    <button
                      type="submit"
                      className={buttonClass(
                        user.isBanned ? "secondary" : "danger",
                        "sm",
                      )}
                    >
                      {user.isBanned ? "Unban" : "Ban"}
                    </button>
                  </form>
                </div>

                <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-3">
                  <ActionForm action={assignUserRoleAction} className="flex items-end gap-2">
                    <input type="hidden" name="userId" value={user.id} />
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Assign role
                      </label>
                      <select name="roleName" className={inputClass} defaultValue="user">
                        {ROLES.map((roleName) => (
                          <option key={roleName} value={roleName}>
                            {roleName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <SubmitButton variant="secondary" className="h-10">
                      Assign
                    </SubmitButton>
                  </ActionForm>

                  {user.roles.length > 0 ? (
                    <div>
                      <p className="mb-1 text-xs font-medium text-slate-600">Remove role</p>
                      <div className="flex flex-wrap gap-1">
                        {user.roles.map((roleName) => (
                          <form key={roleName} action={removeUserRoleAction}>
                            <input type="hidden" name="userId" value={user.id} />
                            <input type="hidden" name="roleName" value={roleName} />
                            <button
                              type="submit"
                              className="rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                            >
                              {roleName} ×
                            </button>
                          </form>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
          <Pagination basePath="/admin/users" searchParams={params} pagination={result.pagination} />
        </>
      )}
    </div>
  );
}
