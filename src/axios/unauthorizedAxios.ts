import axios, { type AxiosInstance } from "axios";


const BASE_URL = import.meta.env.VITE_API_URL;


export const unauthorizedAxios: AxiosInstance = axios.create({
    baseURL: BASE_URL,
  });