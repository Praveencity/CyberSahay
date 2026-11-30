import { current } from "@/lib/security";
import { redirect, notFound } from "next/navigation";
import Editor from "@/components/Editor";
export default async function Page() {
  // Only signed-in Editors can open the guide note form.
  const user = await current();
  if (!user) redirect("/login?next=%2Feditor");
  if (user.role !== "EDITOR") notFound();
  return <Editor />;
}
