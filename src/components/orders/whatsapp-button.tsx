"use client";

import { recordWhatsAppOpenAction } from "@/app/actions/orders";

export function WhatsAppButton({
  href,
  sellerOrderId,
  className,
}: {
  href: string;
  sellerOrderId: string;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        void recordWhatsAppOpenAction(sellerOrderId);
      }}
      className={
        className ??
        "inline-flex h-10 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
      }
    >
      Open WhatsApp
    </a>
  );
}
