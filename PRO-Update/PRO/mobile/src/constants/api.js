import Constants from "expo-constants";

/** Ensure base URL ends with /api (no trailing slash). */
export function normalizeApiBase(url) {
  if (!url || typeof url !== "string") return "";
  let u = url.trim().replace(/\/+$/, "");
  if (!/\/api$/i.test(u)) {
    u = `${u.replace(/\/+$/, "")}/api`;
  }
  return u.replace(/([^:]\/)\/+(?!\/)/g, "$1");
}

/**
 * API base URL — only from env / Expo config (never hardcoded localhost).
 * Set in mobile/.env: EXPO_PUBLIC_API_URL=http://<PC_LAN_IP>:5000/api
 * Then: npx expo start -c
 */
export function getAPIBaseURL() {
  const fromEnv =
    typeof process !== "undefined" && process.env?.EXPO_PUBLIC_API_URL
      ? String(process.env.EXPO_PUBLIC_API_URL).trim()
      : "";

  const extraRaw =
    Constants.expoConfig?.extra?.apiUrl != null
      ? String(Constants.expoConfig.extra.apiUrl).trim()
      : "";
  const fromExtra = extraRaw && extraRaw !== "" ? extraRaw : "";

  const resolved = normalizeApiBase(fromEnv || fromExtra);

  if (resolved) {
    return resolved;
  }

  if (__DEV__) {
    console.warn(
      "[api] EXPO_PUBLIC_API_URL is not set. Add to mobile/.env, e.g.\n" +
        "EXPO_PUBLIC_API_URL=http://YOUR_PC_LAN_IP:5000/api\n" +
        "Restart Metro: npx expo start -c"
    );
  }

  return "";
}

/** Snapshot at import; prefer calling getAPIBaseURL() for current value. */
export const API_BASE_URL = getAPIBaseURL();

export const API_ENDPOINTS = {
  LOGIN: "/auth/login",
  STUDENT_MEAL_STATUS: "/student/meal-status",
  STUDENT_MENU: "/student/menu",
  STUDENT_NOTIFICATIONS: "/student/notifications",
  STUDENT_FACE_REGISTER: "/student/face-register",
};
