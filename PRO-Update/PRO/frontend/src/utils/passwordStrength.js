const strengthFeedback = [];

export const checkPasswordStrong = (password) => {
  const p = String(password || "");

  const checks = [
    { ok: p.length >= 8, key: "length", msg: "at least 8 characters" },
    { ok: /[a-z]/.test(p), key: "lower", msg: "one lowercase letter (a-z)" },
    { ok: /[A-Z]/.test(p), key: "upper", msg: "one uppercase letter (A-Z)" },
    { ok: /[0-9]/.test(p), key: "number", msg: "one number (0-9)" },
    {
      ok: /[^A-Za-z0-9]/.test(p),
      key: "special",
      msg: "one special character (e.g. ! @ # $)",
    },
    { ok: !/\s/.test(p), key: "noSpace", msg: "no spaces" },
  ];

  const missing = checks.filter((c) => !c.ok).map((c) => c.msg);
  const valid = missing.length === 0;
  const score = checks.filter((c) => c.ok).length;

  // Feedback string for UI
  const feedback =
    valid
      ? "Strong password."
      : `Password must include: ${missing.join(", ")}.`;

  return { valid, score, feedback, missing };
};

