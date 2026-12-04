"use client";

import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { buttonClass } from "@/components/ui/button";
import { inputClass, labelClass } from "@/components/ui/primitives";

type VariantRow = {
  id: number;
  sku: string;
  attributes: string;
  price: string;
  stock: string;
};

function emptyRow(id: number): VariantRow {
  return { id, sku: "", attributes: "", price: "", stock: "0" };
}

export function VariantFields() {
  const nextId = useRef(2);
  const [rows, setRows] = useState<VariantRow[]>([emptyRow(1)]);

  function updateRow(id: number, patch: Partial<VariantRow>) {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  }

  function addRow() {
    setRows((current) => [...current, emptyRow(nextId.current++)]);
  }

  function removeRow(id: number) {
    setRows((current) =>
      current.length > 1 ? current.filter((row) => row.id !== id) : current,
    );
  }

  return (
    <div className="space-y-3">
      {rows.map((row, index) => (
        <div
          key={row.id}
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Variant {index + 1}
            </p>
            <button
              type="button"
              onClick={() => removeRow(row.id)}
              disabled={rows.length === 1}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className={labelClass}>
              SKU
              <input
                name="variantSku"
                value={row.sku}
                onChange={(event) =>
                  updateRow(row.id, { sku: event.target.value })
                }
                required
                maxLength={100}
                placeholder="TSHIRT-M"
                className={`${inputClass} mt-1.5 font-mono`}
              />
            </label>
            <label className={labelClass}>
              Options
              <input
                name="variantAttributes"
                value={row.attributes}
                onChange={(event) =>
                  updateRow(row.id, { attributes: event.target.value })
                }
                maxLength={200}
                placeholder="color=Black, size=M"
                className={`${inputClass} mt-1.5`}
              />
            </label>
            <label className={labelClass}>
              Price override
              <input
                name="variantPrice"
                value={row.price}
                onChange={(event) =>
                  updateRow(row.id, { price: event.target.value })
                }
                inputMode="decimal"
                placeholder="Optional"
                className={`${inputClass} mt-1.5`}
              />
            </label>
            <label className={labelClass}>
              Stock
              <input
                name="variantStock"
                value={row.stock}
                onChange={(event) =>
                  updateRow(row.id, { stock: event.target.value })
                }
                type="number"
                min={0}
                max={1_000_000}
                required
                className={`${inputClass} mt-1.5`}
              />
            </label>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={addRow}
        className={buttonClass("secondary", "sm")}
      >
        <Plus className="h-4 w-4" />
        Add variant
      </button>
    </div>
  );
}
