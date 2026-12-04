import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";

import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { cities as citiesTable, userAddresses } from "@/lib/db/schema";
import { listCities } from "@/lib/catalog";
import {
  deleteAddressAction,
  saveAddressAction,
  setDefaultAddressAction,
} from "@/app/actions/auth";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import {
  Badge,
  Card,
  Field,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";

export const metadata: Metadata = { title: "My addresses" };

export default async function AddressesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const user = await requireUser("/account/addresses");
  const { edit } = await searchParams;

  const [addresses, cities] = await Promise.all([
    db
      .select({
        id: userAddresses.id,
        fullName: userAddresses.fullName,
        phoneNumber: userAddresses.phoneNumber,
        cityId: userAddresses.cityId,
        address: userAddresses.address,
        additionalInformation: userAddresses.additionalInformation,
        isDefault: userAddresses.isDefault,
        cityName: citiesTable.name,
      })
      .from(userAddresses)
      .leftJoin(citiesTable, eq(userAddresses.cityId, citiesTable.id))
      .where(eq(userAddresses.userId, user.id))
      .orderBy(desc(userAddresses.isDefault), desc(userAddresses.createdAt)),
    listCities(),
  ]);

  const editing = edit ? addresses.find((address) => address.id === edit) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Addresses"
        description="Save delivery addresses to speed up checkout."
      />

      <div className="space-y-3">
        {addresses.length === 0 ? (
          <Card className="p-5 text-sm text-slate-600">
            No saved addresses yet. Add one below.
          </Card>
        ) : (
          addresses.map((address) => (
            <Card key={address.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">
                      {address.fullName}
                    </p>
                    {address.isDefault ? (
                      <Badge tone="bg-teal-50 text-teal-700 ring-teal-200">
                        Default
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{address.phoneNumber}</p>
                  <p className="text-sm text-slate-600">
                    {address.address}
                    {address.cityName ? `, ${address.cityName}` : ""}
                  </p>
                  {address.additionalInformation ? (
                    <p className="text-xs text-slate-500">
                      {address.additionalInformation}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/account/addresses?edit=${address.id}`}
                    className="rounded-md px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50"
                  >
                    Edit
                  </Link>
                  {!address.isDefault ? (
                    <form action={setDefaultAddressAction}>
                      <input type="hidden" name="addressId" value={address.id} />
                      <button
                        type="submit"
                        className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                      >
                        Set default
                      </button>
                    </form>
                  ) : null}
                  <form action={deleteAddressAction}>
                    <input type="hidden" name="addressId" value={address.id} />
                    <button
                      type="submit"
                      className="rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            {editing ? "Edit address" : "Add address"}
          </h2>
          {editing ? (
            <Link
              href="/account/addresses"
              className="text-xs font-medium text-teal-700 hover:text-teal-800"
            >
              Cancel edit
            </Link>
          ) : null}
        </div>
        <ActionForm action={saveAddressAction} className="mt-4">
          {editing ? (
            <input type="hidden" name="addressId" value={editing.id} />
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="fullName">
              <input
                id="fullName"
                name="fullName"
                required
                defaultValue={editing?.fullName ?? user.fullName}
                className={inputClass}
              />
            </Field>
            <Field label="Phone number" htmlFor="phoneNumber">
              <input
                id="phoneNumber"
                name="phoneNumber"
                required
                defaultValue={editing?.phoneNumber ?? user.phoneNumber ?? ""}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="City" htmlFor="cityId">
            <select
              id="cityId"
              name="cityId"
              required
              defaultValue={editing?.cityId ?? ""}
              className={inputClass}
            >
              <option value="">Choose a city</option>
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Address" htmlFor="address">
            <textarea
              id="address"
              name="address"
              required
              rows={3}
              defaultValue={editing?.address ?? ""}
              className={inputClass}
            />
          </Field>
          <Field
            label="Additional information"
            htmlFor="additionalInformation"
            hint="Building, floor, landmark..."
          >
            <input
              id="additionalInformation"
              name="additionalInformation"
              defaultValue={editing?.additionalInformation ?? ""}
              className={inputClass}
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              name="isDefault"
              defaultChecked={editing?.isDefault ?? addresses.length === 0}
              className="h-4 w-4 rounded border-slate-300 text-teal-700"
            />
            Use as my default address
          </label>
          <SubmitButton>{editing ? "Save address" : "Add address"}</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}
