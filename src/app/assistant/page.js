import ComplaintAssistant from "../../components/complaints/ComplaintAssistant";
import { starters } from "@/config/starters";
import { current } from "@/lib/auth";
import { redirect } from "next/navigation";

export const viewport = { interactiveWidget: "resizes-content" };

export default async function AssistantPage({ searchParams }) {
  if ((await current())?.role === "ADMIN") {
    redirect("/admin");
  }

  const { id, starter, suggest } = await searchParams;
  const initialId = typeof id === "string" && id ? id : null;
  // Resuming an existing draft takes precedence over a starter prompt.
  const selected = initialId ? undefined : starters.find((item) => item.id === starter);

  const suggested = initialId || selected ? undefined : starters.find((item) => item.id === suggest);

  return (
    <ComplaintAssistant
      key={initialId ? "draft-" + initialId : "new-" + (selected?.id || "")}
      initialId={initialId}
      initialStarter={selected?.prompt}
      suggestedStarter={suggested?.id}
    />
  );
}
