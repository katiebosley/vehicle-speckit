/** Comma-separated emails allowed to use PUT /profile/test-role (case-insensitive). */
export const parseTestRoleEmails = (raw = process.env.TEST_ROLE_EMAILS) => {
  if (!raw || typeof raw !== "string") {
    return new Set();
  }

  return new Set(
    raw
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  );
};

/**
 * Empty allowlist: enabled only outside production (local/test DX).
 * Non-empty allowlist: only listed emails, including in production.
 */
export const canSwitchTestRole = (email, env = process.env) => {
  const allowed = parseTestRoleEmails(env.TEST_ROLE_EMAILS);
  const normalized = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (allowed.size === 0) {
    return env.NODE_ENV !== "production";
  }

  return Boolean(normalized) && allowed.has(normalized);
};
