import { Profile } from "@/types";
import { cache } from "react";
import { serverFetch } from "./fetcher";

/**
 * [SERVER] Lấy thông tin profile của người dùng hiện tại.
 */
export const getMyProfileSC = cache(async (): Promise<Profile | null> => {
  return serverFetch<Profile>("/api/users/me", {
    next: { tags: ["my-profile"] },
  });
});
