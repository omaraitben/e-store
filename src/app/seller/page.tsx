import { redirect } from "next/navigation";

import { requireSeller } from "@/lib/auth/guards";

export default async function SellerDashboardPage() {
  await requireSeller();
  redirect("/seller/products");
}
