/** In-memory token for axios; kept in sync by AuthProvider with persisted auth. */
let syncToken = null;

export const setSyncAuthToken = (token) => {
  syncToken = token || null;
};

export const getSyncAuthToken = () => syncToken;
