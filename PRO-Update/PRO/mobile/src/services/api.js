import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getAPIBaseURL } from "../constants/api";
import { getSyncAuthToken, setSyncAuthToken } from "../authTokenStore";

const api = axios.create({
  baseURL: "",
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
  },
});

const AUTH_SKIP = ["/auth/login", "/auth/register"];

const shouldAttachAuth = (url) => {
  const path = typeof url === "string" ? url : "";
  return !AUTH_SKIP.some((p) => path.startsWith(p));
};

api.interceptors.request.use(async (config) => {
  config.baseURL = getAPIBaseURL();

  if (shouldAttachAuth(config.url || "")) {
    let token = getSyncAuthToken();
    if (!token) {
      try {
        token = await AsyncStorage.getItem("token");
        if (token) {
          setSyncAuthToken(token);
        }
      } catch {
        /* ignore */
      }
    }
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } else {
    delete config.headers.Authorization;
  }

  return config;
});

export default api;
