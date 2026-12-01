import { db } from "@/lib/db";
import { current, validEmail } from "@/lib/auth";

// POST & PATCH /api/admin/accounts — Used by the Admin dashboard to look up members/editors and change roles.
const managedRoles = ["MEMBER", "EDITOR"];

export async function POST(request) {
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }
  if (user.role !== "ADMIN") {
    return Response.json(
      { error: "Admin access required." },
      { status: 403 },
    );
  }

  const data = await request.json().catch(() => null);
  const email = validEmail(data?.email);
  if (!email) {
    return Response.json(
      { error: "Invalid email address." },
      { status: 400 },
    );
  }

  const account = await db.user.findUnique({
    where: { email, role: { in: managedRoles } },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!account) {
    return Response.json(
      { error: "No member or editor found for this email." },
      { status: 404 },
    );
  }

  return Response.json({ account });
}

export async function PATCH(request) {
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }
  if (user.role !== "ADMIN") {
    return Response.json(
      { error: "Admin access required." },
      { status: 403 },
    );
  }

  const data = await request.json().catch(() => null);
  if (!data || !managedRoles.includes(data.currentRole) || !managedRoles.includes(data.role)) {
    return Response.json(
      { error: "Choose Member or Guide editor." },
      { status: 400 },
    );
  }

  if (typeof data.id !== "string" || !data.id.trim() || data.id.length > 100) {
    return Response.json(
      { error: "Invalid field." },
      { status: 400 },
    );
  }

  const { count } = await db.user.updateMany({
    where: { id: data.id.trim(), role: data.currentRole },
    data: { role: data.role },
  });
  if (!count) {
    return Response.json(
      { error: "Account access changed. Look up the account again." },
      { status: 409 },
    );
  }

  return Response.json({ role: data.role });
}
