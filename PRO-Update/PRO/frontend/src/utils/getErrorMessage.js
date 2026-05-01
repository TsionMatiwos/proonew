export const getErrorMessage = (err, fallback = "Error occurred. Please try again.") => {
  const msg =
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message;

  if (!msg) return fallback;

  // Sometimes browser/hosting error strings look like:
  // "localhost: 5174 says: <text>"
  // Strip that prefix so the user sees a clean message.
  const cleaned = String(msg).replace(/localhost:\s*\d+\s+says:?\s*/i, "");

  return cleaned || fallback;
};

