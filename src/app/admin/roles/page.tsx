import type { Metadata } from "next";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { db } from "@/lib/db";
import { permissions, rolePermissions, roles } from "@/lib/db/schema";
import { asc } from "drizzle-orm";
import { updateRolePermissionsAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Card, PageHeader } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Roles & permissions" };

export default async function AdminRolesPage() {
  await requirePermission(PERMISSIONS.rolesManage);

  const [roleRows, permissionRows, grants] = await Promise.all([
    db.select().from(roles).orderBy(asc(roles.name)),
    db.select().from(permissions).orderBy(asc(permissions.name)),
    db.select().from(rolePermissions),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Roles & permissions"
        description="Grant granular permissions to panel admins and moderators. The admin role always has every permission."
      />

      <div className="space-y-4">
        {roleRows.map((role) => {
          const granted = new Set(
            grants
              .filter((grant) => grant.roleId === role.id)
              .map((grant) => grant.permissionId),
          );
          const isAdmin = role.name === "admin";
          return (
            <Card key={role.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold capitalize text-slate-900">
                    {role.name.replace("_", " ")}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {role.description ?? "No description"}
                  </p>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {isAdmin ? permissionRows.length : granted.size} of{" "}
                  {permissionRows.length} permissions
                </span>
              </div>

              <ActionForm action={updateRolePermissionsAction} className="mt-4">
                <input type="hidden" name="roleId" value={role.id} />
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {permissionRows.map((permission) => (
                    <label
                      key={permission.id}
                      className="flex items-start gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"
                    >
                      <input
                        type="checkbox"
                        name="permissionIds"
                        value={permission.id}
                        defaultChecked={isAdmin || granted.has(permission.id)}
                        disabled={isAdmin}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700"
                      />
                      <span>
                        <span className="block font-mono text-[11px] font-semibold text-slate-800">
                          {permission.name}
                        </span>
                        <span className="text-slate-500">
                          {permission.description ?? ""}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
                {isAdmin ? (
                  <p className="text-xs text-slate-500">
                    Admin permissions cannot be edited.
                  </p>
                ) : (
                  <SubmitButton variant="secondary">Save permissions</SubmitButton>
                )}
              </ActionForm>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
