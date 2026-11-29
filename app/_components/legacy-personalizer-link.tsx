"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export function LegacyPersonalizerLink() {
  const router = useRouter();
  useEffect(() => {
    if (
      location.hash === "#personalizador" ||
      new URLSearchParams(location.search).has("productSlug")
    )
      router.replace(`/personalizador${location.search}`);
  }, [router]);
  return null;
}
