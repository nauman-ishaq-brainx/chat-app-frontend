import axios, { type AxiosInstance } from "axios";


const BASE_URL = import.meta.env.VITE_API_URL;


export const authorizedAxios: AxiosInstance = axios.create({
    baseURL: BASE_URL,
  });


  authorizedAxios.interceptors.request.use((config) => {
    const token = localStorage.getItem("jwtToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });