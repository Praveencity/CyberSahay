import { redirect } from "next/navigation";

export default function Page() {
  redirect("/awareness?view=feed");
}
