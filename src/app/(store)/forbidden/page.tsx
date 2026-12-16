import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { buttonClass } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <ShieldAlert className="h-12 w-12 text-rose-500" />
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Access denied</h1>
      <p className="mt-2 text-sm text-slate-600">
        This area is reserved for the store admin.
      </p>
      <Link href="/" className={`${buttonClass("primary", "md")} mt-6`}>
        Back home
      </Link>
    </div>
  );
}
