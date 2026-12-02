import Auth from "@/components/account/Auth";
import { authReturnPath } from "@/lib/account-validation";

export default async function RegisterPage({ searchParams }) {
  const { next } = await searchParams;
  return <Auth register returnPath={authReturnPath(next)} />;
}
