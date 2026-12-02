import { Fingerprint, MailWarning, MessageSquarePlus, ShieldAlert, UserCheck, WalletCards } from "lucide-react";

// The home page and assistant use configured starter IDs backed by real application categories.
export const starters = [
  { id: "payment", topic: "money", Icon: WalletCards, title: "starterPayment", description: "descPayment", prompt: "promptPayment" },
  { id: "message", topic: "messages", Icon: MailWarning, title: "starterMessage", description: "descMessage", prompt: "promptMessage" },
  { id: "account", topic: "accounts", Icon: Fingerprint, title: "starterAccount", description: "descAccount", prompt: "promptAccount" },
  { id: "identity", topic: "accounts", Icon: UserCheck, title: "starterIdentity", description: "descIdentity", prompt: "promptIdentity" },
  { id: "harassment", topic: "messages", Icon: ShieldAlert, title: "starterHarassment", description: "descHarassment", prompt: "promptHarassment" },
  { id: "other", topic: "other", Icon: MessageSquarePlus, title: "starterOther", description: "descOther", prompt: "promptOther" },
];
