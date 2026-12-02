import { current } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import AdminPanel from "@/components/admin/AdminPanel";

export default async function AdminPage() {
  // Check the session and role on the server before rendering Admin tools.
  const user = await current();
  if (!user) {
    redirect("/login?next=%2Fadmin");
  }

  if (user.role !== "ADMIN") {
    notFound();
  }

  return <AdminPanel />;
}
