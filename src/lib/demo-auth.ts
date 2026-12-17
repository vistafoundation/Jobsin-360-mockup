import type {
  CountryCode,
  DemoAccount,
  DemoSession,
  OrganizationData,
} from "@/types/auth";

export const DEMO_MOBILE_NUMBER = "9000000000";
export const DEMO_VISTA_USER_ID = "vista_demo";
export const DEMO_PASSWORD = "Demo1234";
export const LIMIT_DEMO_NUMBER = "9000000001";
export const DEMO_OTP_CODE = "123456";
export const COUNTRY_CODES: CountryCode[] = ["+91", "+1", "+44", "+971"];

const DEMO_SESSION_KEY = "jobsinFinalWelcomeSession";
const DEMO_ACCOUNTS_KEY = "jobsinSignupDemoV6";

export const DEMO_ORG: OrganizationData = {
  company: "Vista’s Learning",
  type: "Private company",
  industry: "Education technology",
  city: "Bengaluru",
  size: "11–50",
  role: "Founder / Owner",
  authorized: true,
};

export const SAMPLE_ACCOUNTS: Record<string, DemoAccount> = {
  [`mobile:+91${DEMO_MOBILE_NUMBER}`]: {
    name: "Demo User",
    headline: "Founder",
    location: "Bengaluru",
    activeOrg: 0,
    orgs: [DEMO_ORG],
    ...DEMO_ORG,
  },
  [`mobile:+91${LIMIT_DEMO_NUMBER}`]: {
    name: "Device Limit Demo User",
    orgs: [],
  },
  "email:demo@example.com": {
    name: "Demo User",
    email: "demo@example.com",
    orgs: [],
  },
  [`vista:${DEMO_VISTA_USER_ID}`]: {
    name: "Vista Demo User",
    headline: "Founder",
    location: "Bengaluru",
    activeOrg: 0,
    orgs: [DEMO_ORG],
    ...DEMO_ORG,
  },
};

const inMemoryAccounts: Record<string, DemoAccount> = {};

export function isValidEmail(email: string): boolean {
  return /^\S+@\S+\.\S+$/.test(email.trim());
}

export function normalizeMobileInput(raw: string): string {
  return raw.trim().replace(/^[+]?0+/, "").replace(/\s/g, "");
}

export function isValidMobile(mobile: string): boolean {
  return /^\d{7,15}$/.test(mobile.replace(/\s/g, ""));
}

export function keyForMethod(
  method: "mobile" | "email" | "google" | "vista",
  country: CountryCode,
  mobile: string,
  identifier: string
): string {
  if (method === "mobile") {
    return `mobile:${country || "+91"}${mobile.replace(/\s/g, "")}`;
  }
  if (method === "vista") {
    return `vista:${identifier.trim().toLowerCase()}`;
  }
  return `email:${identifier.trim().toLowerCase()}`;
}

export function getSavedAccounts(): Record<string, DemoAccount> {
  if (typeof window === "undefined") return { ...inMemoryAccounts };
  try {
    const raw = window.localStorage.getItem(DEMO_ACCOUNTS_KEY);
    return { ...(raw ? JSON.parse(raw) : {}), ...inMemoryAccounts };
  } catch {
    return { ...inMemoryAccounts };
  }
}

export function getAccountByKey(key: string): DemoAccount | null {
  const saved = getSavedAccounts();
  if (Object.hasOwn(saved, key)) {
    return structuredClone(saved[key]);
  }
  if (Object.hasOwn(SAMPLE_ACCOUNTS, key)) {
    return { ...structuredClone(SAMPLE_ACCOUNTS[key]), authkey: key };
  }
  return null;
}

export function saveAccountRecord(account: DemoAccount): void {
  if (account.previewOrganization || !account.authkey) return;
  const sanitized: DemoAccount = { ...account };
  inMemoryAccounts[account.authkey] = sanitized;
  if (typeof window === "undefined") return;
  try {
    const all = getSavedAccounts();
    all[account.authkey] = sanitized;
    window.localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function startDemoSession(key: string): DemoSession {
  const session: DemoSession = {
    key,
    expiresAt: Date.now() + 15 * 60 * 1000,
  };
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage errors
    }
  }
  return session;
}

export function clearDemoSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getActiveSessionAccount(): DemoAccount | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as DemoSession | null;
    if (!session || !(session.expiresAt > Date.now())) {
      clearDemoSession();
      return null;
    }
    return getAccountByKey(session.key);
  } catch {
    return null;
  }
}

export function getOrganizationIndex(account: DemoAccount): number {
  const orgs = account.orgs ?? [];
  if (
    account.activeOrg != null &&
    account.activeOrg >= 0 &&
    orgs[account.activeOrg]?.company
  ) {
    return account.activeOrg;
  }
  return orgs.findIndex((org) => Boolean(org.company));
}

export async function deriveDemoPassword(
  password: string,
  salt: number[]
): Promise<string> {
  const key = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const hash = await window.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new Uint8Array(salt),
      iterations: 100000,
      hash: "SHA-256",
    },
    key,
    256
  );
  return [...new Uint8Array(hash)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
