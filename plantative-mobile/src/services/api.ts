import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE_URL = "http://10.0.2.2:5000/api/v1";

let logoutSubtitle: () => void = () => { };

export const setLogoutHandler = (handler: () => void) => {
  logoutSubtitle = handler;
};


export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      console.warn("Unauthorized! Clearing session...");
      await Promise.all([
        AsyncStorage.removeItem("token"),
        AsyncStorage.removeItem("role"),
      ]);
      logoutSubtitle();
    }

    return Promise.reject(error);
  }
);
