import { db } from "@/lib/db";
import {
  body,
  current,
  emailAddress,
  endpoint,
  fail,
  hash,
  language,
  limit,
  matches,
  owner,
  publicFields,
  session,
  string,
} from "@/lib/security";
export const GET = endpoint(async () => ({ user: await current() }));
function passwordValue(value, creating = false) {
  if (
    typeof value !== "string" ||
    value.length > 256 ||
    value.length < (creating ? 12 : 1)
  )
    fail(400, "Use a password of 12 to 256 characters.");
  return value;
}
export const POST = endpoint(async (req) => {
  const data = await body(req);
  const activeSession = await session();
  if (data.action === "logout") {
    activeSession.destroy();
    return { user: null };
  }
  // Registration and sign-in can run before a session has been established.
  if (["register", "login"].includes(data.action)) {
    const email = emailAddress(data.email);
    await limit("auth:" + email, 12, 900);
    await limit("auth-global", 600, 60);
    const password = passwordValue(data.password, data.action === "register");
    let user;
    if (data.action === "register") {
      const name = string(data.name, 1, 100);
      try {
        user = await db.user.create({
          data: {
            email,
            name,
            passwordHash: await hash(password),
            language: language(data.language || "en"),
          },
        });
      } catch (e) {
        if (e.code === "P2002")
          fail(409, "An account already exists for this email.");
        throw e;
      }
    } else {
      user = await db.user.findUnique({ where: { email } });
      const ok = await matches(
        password,
        user?.passwordHash || "dummy." + "00".repeat(64),
      );
      if (!user || !ok) fail(401, "Invalid email or password.");
      if (data.adminLogin === true && user.role !== "ADMIN")
        fail(403, "This account does not have Admin access.");
    }
    activeSession.uid = user.id;
    activeSession.version = user.sessionVersion;
    await activeSession.save();
    return {
      user: Object.fromEntries(
        Object.keys(publicFields).map((k) => [k, user[k]]),
      ),
    };
  }
  const user = await owner();
  await limit("account:" + user.id, 40, 600);
  if (data.action === "update")
    return {
      user: await db.user.update({
        where: { id: user.id },
        data: { name: string(data.name, 1, 100), language: language(data.language) },
        select: publicFields,
      }),
    };
  if (!["clear", "delete", "password"].includes(data.action))
    fail(400, "Unknown action.");
  const record = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  // Destructive and password actions require the current password.
  if (!(await matches(passwordValue(data.password), record.passwordHash)))
    fail(403, "Incorrect current password.");
  if (data.action === "delete") {
    await db.user.delete({
      where: { id: user.id, sessionVersion: record.sessionVersion },
    });
    activeSession.destroy();
    return { user: null };
  }
  if (data.action === "clear") {
    await db.complaint.deleteMany({ where: { userId: user.id } });
    return { user };
  }
  const updated = await db.user.update({
    where: { id: user.id, sessionVersion: record.sessionVersion },
    data: {
      passwordHash: await hash(passwordValue(data.newPassword, true)),
      // Old cookies stop matching after the password changes.
      sessionVersion: { increment: 1 },
    },
  });
  activeSession.version = updated.sessionVersion;
  await activeSession.save();
  return { user };
});
