// client/src/lib/axios.ts
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export const serverApi = axios.create({
  baseURL: API_URL,
});
