import Assistant from "../../components/complaints/Assistant";
import { starters } from "@/config/starters";

export default async function AssistantPage({ searchParams }) {
  const { id, starter } = await searchParams;
  const initialId = typeof id === "string" && id ? id : null;
  // Resuming an existing draft takes precedence over a starter prompt.
  const selected = initialId ? undefined : starters.find((item) => item.id === starter);

  return (
    <Assistant
      key={initialId ? "draft-" + initialId : "new-" + (selected?.id || "")}
      initialId={initialId}
      initialStarter={selected?.prompt}
    />
  );
}
