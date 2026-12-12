"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/admin", "Overview"],
  ["/admin/orders", "Orders"],
  ["/admin/customers", "Customers & feedback"],
  ["/admin/conversations", "Conversations"],
  ["/admin/products", "Product info"],
  ["/admin/features", "Feature tracker"],
  ["/admin/commercial", "Pricing & approvals"],
  ["/admin/growth", "Growth & campaigns"],
  ["/admin/agents", "Agents"],
  ["/admin/simulations", "Simulations"],
  ["/admin/audit", "Audit log"],
] as const;

export function SideNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-2 pb-3 lg:flex-col lg:overflow-visible">
      {LINKS.map(([href, text]) => {
        const active = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-md px-3 py-2 text-sm ${active ? "bg-fire/15 text-fire-2" : "text-muted hover:bg-surface-2 hover:text-text"}`}
          >
            {text}
          </Link>
        );
      })}
    </nav>
  );
}
