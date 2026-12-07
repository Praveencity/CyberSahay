import ComplaintDashboard from "../../components/complaints/ComplaintDashboard";
import { current } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  if ((await current())?.role === "ADMIN") {
    redirect("/admin");
  }

  return <ComplaintDashboard />;
}
