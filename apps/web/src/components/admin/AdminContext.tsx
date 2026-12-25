"use client";

import { createContext, useContext } from "react";
import type { ApiEnvelope } from "@/lib/api";

export interface AdminRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

export interface AdminApiContextValue {
  request<T>(path: string, options?: AdminRequestOptions): Promise<T>;
  requestEnvelope<T>(path: string, options?: AdminRequestOptions): Promise<ApiEnvelope<T>>;
}

export const AdminApiContext = createContext<AdminApiContextValue | null>(null);

export function useAdminApi(): AdminApiContextValue {
  const value = useContext(AdminApiContext);
  if (!value) throw new Error("Admin API must be used inside the admin shell.");
  return value;
}
