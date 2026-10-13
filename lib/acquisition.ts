/** Only a closed list of campaign labels can enter analytics; never raw URLs or user input. */
export function acquisitionSource(search: string, referrer: string) {
  const params = new URLSearchParams(search);
  if (params.get("utm_source")?.toLowerCase() === "instagram") return "instagram";
  try {
    const hostname = new URL(referrer).hostname.toLowerCase();
    if (hostname === "instagram.com" || hostname.endsWith(".instagram.com")) return "instagram";
  } catch { /* Empty or malformed referrers are not attribution. */ }
  return "direct_or_other";
}
