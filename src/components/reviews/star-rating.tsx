"use client";

import { useId, useState } from "react";
import { Star } from "lucide-react";

import { cn } from "@/lib/cn";

const RATING_LABELS = [
  "Poor",
  "Fair",
  "Good",
  "Very good",
  "Excellent",
] as const;

export function StarRatingInput({
  name = "rating",
  defaultValue = 5,
  label = "Rating",
  idPrefix,
}: {
  name?: string;
  defaultValue?: number;
  label?: string;
  idPrefix?: string;
}) {
  const initial = Math.min(5, Math.max(1, defaultValue));
  const [value, setValue] = useState(initial);
  const [hovered, setHovered] = useState<number | null>(null);
  const active = hovered ?? value;
  const generatedId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const idPrefixValue = idPrefix ?? `${name}-${generatedId}`;

  return (
    <fieldset
      className="space-y-1"
      onMouseLeave={() => setHovered(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setHovered(null);
        }
      }}
      aria-label={label}
    >
      <legend className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </legend>
      <div className="flex items-center gap-1.5">
        <div className="flex items-center gap-0.5" role="radiogroup" aria-label={label}>
          {[1, 2, 3, 4, 5].map((rating) => {
            const id = `${idPrefixValue}-${rating}`;
            const filled = rating <= active;
            return (
              <label
                key={rating}
                htmlFor={id}
                className="cursor-pointer rounded-md p-0.5 transition focus-within:ring-2 focus-within:ring-teal-200"
                onMouseEnter={() => setHovered(rating)}
              >
                <input
                  id={id}
                  type="radio"
                  name={name}
                  value={rating}
                  checked={value === rating}
                  onChange={() => setValue(rating)}
                  onFocus={() => setHovered(rating)}
                  required={rating === 1}
                  className="sr-only"
                />
                <Star
                  aria-hidden="true"
                  className={cn(
                    "h-8 w-8 transition duration-150",
                    filled
                      ? "fill-amber-400 text-amber-400"
                      : "fill-transparent text-slate-300",
                    hovered === rating && "scale-110",
                  )}
                  strokeWidth={1.75}
                />
                <span className="sr-only">
                  {rating} star{rating === 1 ? "" : "s"} — {RATING_LABELS[rating - 1]}
                </span>
              </label>
            );
          })}
        </div>
        <span
          aria-live="polite"
          className="ml-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200"
        >
          {active}/5 · {RATING_LABELS[active - 1]}
        </span>
      </div>
    </fieldset>
  );
}
