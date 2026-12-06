import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasValidAdminSession } from "@/lib/admin-api";
import { AdminChrome } from "@/components/admin/admin-chrome";

export const metadata: Metadata = {
  title: "Ministry Dashboard — Eagles Prophetic Ministries",
  robots: { index: false, follow: false },
};

/** Server-side authorization: every /admin page renders only with a valid session. */
export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authorized = await hasValidAdminSession();
  if (!authorized) {
    redirect("/admin/login");
  }
  return <AdminChrome>{children}</AdminChrome>;
}
