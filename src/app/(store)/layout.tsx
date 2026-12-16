import { CartProvider } from "@/components/cart/cart-provider";
import { SiteFooter, SiteHeader } from "@/components/layout/site-header";

export default function StoreLayout({ children }: LayoutProps<"/">) {
  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>
    </CartProvider>
  );
}
