"use client";
import { useEffect } from "react";
/** Legacy order screens are gated off for launch; load their stylesheet only when used. */
export function LegacyStyles() {
  useEffect(() => {
    void import("../legacy.css");
  }, []);
  return null;
}
