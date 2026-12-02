import { current } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import GuideEditor from "@/components/awareness/GuideEditor";

export default async function EditorPage() {
  // Only signed-in Editors can open the guide note form.
  const user = await current();
  if (!user) {
    redirect("/login?next=%2Feditor");
  }

  if (user.role !== "EDITOR") {
    notFound();
  }

  return <GuideEditor />;
}
