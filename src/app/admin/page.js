import { current } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import Admin from "@/components/admin/Admin";

export default async function AdminPage() {
  // Check the session and role on the server before rendering the Admin tools.
  const user = await current();
  if (!user) redirect("/login?next=%2Fadmin");
  if (user.role !== "ADMIN") notFound();
  return <Admin />;
}
