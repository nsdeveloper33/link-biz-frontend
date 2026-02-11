"use client";

import { usePathname } from "next/navigation";
import { PublicLayout } from "./PublicLayout";
import { AuthLayout } from "./AuthLayout";
import { DashboardLayout } from "./DashboardLayout";
import { AdminLayout } from "./AdminLayout";

export function LayoutSwitcher({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) {
    return <AdminLayout>{children}</AdminLayout>;
  }
  if (pathname?.startsWith("/dashboard")) {
    return <DashboardLayout>{children}</DashboardLayout>;
  }
  if (pathname === "/login" || pathname === "/register") {
    return <AuthLayout>{children}</AuthLayout>;
  }
  return <PublicLayout>{children}</PublicLayout>;
}
