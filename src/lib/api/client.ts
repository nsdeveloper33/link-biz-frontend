"use client";

import axios from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000",
  withCredentials: false,
});

/** Headers for authenticated requests. Use with get/post/put/delete. */
export function authHeaders(token: string | null) {
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as any;

    return (
      (typeof data?.message === "string" && data.message) ||
      (Array.isArray(data?.errors) && data.errors.join(", ")) ||
      "Something went wrong. Please try again."
    );
  }
  return "Something went wrong. Please try again.";
}

