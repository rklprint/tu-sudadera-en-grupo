import { getChatGPTUser, requireChatGPTUser, type ChatGPTUser } from "@/app/chatgpt-auth";
import { getSiteRuntimeEnv } from "@/lib/runtime-env";
import { headers } from 'next/headers';
import { verifyAccessJwt } from './access-jwt';

function allowedAdminEmails(): string[] {
  return String(getSiteRuntimeEnv().ADMIN_EMAIL || "")
    .split(",")
    .map(email => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string): boolean {
  const allowlist = allowedAdminEmails();
  return allowlist.length > 0 && allowlist.includes(email.trim().toLowerCase());
}

export async function requireAdminPage(returnTo = "/admin"): Promise<ChatGPTUser | null> {
  if (getSiteRuntimeEnv().TRUST_OPENAI_IDENTITY_HEADERS !== 'true') return getAdminApiUser();
  const user = await requireChatGPTUser(returnTo);
  return isAdminEmail(user.email) ? user : null;
}

export async function getAdminApiUser(): Promise<ChatGPTUser | null> {
  const env = getSiteRuntimeEnv();
  if (env.CF_ACCESS_TEAM_DOMAIN && env.CF_ACCESS_AUD) {
    const token = (await headers()).get('cf-access-jwt-assertion') || '';
    const issuer = `https://${env.CF_ACCESS_TEAM_DOMAIN.replace(/^https:\/\//, '').replace(/\/$/, '')}`;
    const email = await verifyAccessJwt(token, issuer, env.CF_ACCESS_AUD);
    return email && isAdminEmail(email) ? {email, displayName:email, fullName:null} : null;
  }
  const user = await getChatGPTUser();
  return user && isAdminEmail(user.email) ? user : null;
}
