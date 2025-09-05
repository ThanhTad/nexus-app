"use client";

import { useEffect, useState } from "react";

/**
 * A hook to safely get the window origin.
 * Returns the origin of the current window, or an empty string if not available.
 * This hook prevents hydration errors by only resolving the origin on the client side.
 */
export const useOrigin = () => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "";

  if (!mounted) {
    return "";
  }

  return origin;
};
