// Shared account rules for the browser form and the account API.
export const accountLimits = {
  name: 100,
  email: 254,
  passwordMin: 12,
  passwordMax: 256,
};

export const passwordRuleError = `Use a password of ${accountLimits.passwordMin} to ${accountLimits.passwordMax} characters.`;

export function validEmail(value) {
  if (typeof value !== "string") {
    return null;
  }

  const email = value.trim().toLowerCase();
  if (
    email.length < 3 ||
    email.length > accountLimits.email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return null;
  }

  return email;
}

export function validAccountName(value) {
  return typeof value === "string" && value.length <= accountLimits.name && Boolean(value.trim());
}

// Sign-in still accepts the full range of existing passwords.
export function validPassword(value, creating = false) {
  const minLength = creating ? accountLimits.passwordMin : 1;
  return (
    typeof value === "string" &&
    value.length >= minLength &&
    value.length <= accountLimits.passwordMax
  );
}

export function authReturnPath(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard";
  }

  try {
    const base = "https://cybersahay.invalid";
    const destination = new URL(value, base);
    const allowedRoutes =
      /^\/(assistant|complaints|dashboard|profile|editor|admin|awareness)(\/|$)/;

    if (destination.origin !== base || !allowedRoutes.test(destination.pathname)) {
      return "/dashboard";
    }
    if (/^\/admin\/?$/.test(destination.pathname)) {
      return "/admin";
    }
    return destination.pathname + destination.search;
  } catch {
    return "/dashboard";
  }
}
