import { db } from "@/lib/db";
import { body, emailAddress, endpoint, fail, limit, owner, string } from "@/lib/security";

// The Admin page manages Member and Editor accounts.
const managedRoles = ["MEMBER", "EDITOR"];

// Require a signed-in account, then check its current database role.
async function requireAdmin() {
  const user = await owner();
  if (user.role !== "ADMIN") fail(403, "Admin access required.");
  await limit("manage-roles:" + user.id, 60, 600);
}

// Look up an account by its exact registered email.
export const POST = endpoint(async (request) => {
  await requireAdmin();
  const { email } = await body(request);
  const account = await db.user.findUnique({
    where: { email: emailAddress(email), role: { in: managedRoles } },
    // Return the fields needed by the Admin form and exclude credentials.
    select: { id: true, name: true, email: true, role: true },
  });
  if (!account) fail(404, "No member or editor found for this email.");
  return { account };
});

export const PATCH = endpoint(async (request) => {
  await requireAdmin();
  // The form sends the role it loaded and the new role the Admin selected.
  const { id, currentRole, role } = await body(request);
  if (!managedRoles.includes(currentRole) || !managedRoles.includes(role))
    fail(400, "Choose Member or Guide editor.");
  // Compare with the role shown in the form to avoid overwriting a newer change.
  const { count } = await db.user.updateMany({
    where: { id: string(id, 1, 100), role: currentRole },
    data: { role },
  });
  // A unique ID can match at most one row. Zero matches means the form needs to reload.
  if (!count) fail(409, "Account access changed. Look up the account again.");
  return { role };
});
