import Auth from "@/components/account/Auth";
import { authReturnPath } from "@/lib/account-validation";

export default async function LoginPage({ searchParams }) {
  const { next } = await searchParams;
  const returnPath = authReturnPath(next);
  return <Auth key={returnPath === "/admin" ? "admin" : "account"} returnPath={returnPath} />;
}
