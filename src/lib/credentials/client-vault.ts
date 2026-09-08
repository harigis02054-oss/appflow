/**
 * Client-side helper for managing user-entered credentials in browser localStorage
 * and mirroring to document.cookie (Base64 encoded) and custom HTTP headers.
 * This guarantees persistence on serverless platforms like Vercel where files cannot be written.
 */

export function getLocalVault(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem("appflow_vault");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed === "object" && parsed !== null) return parsed;
    }
  } catch {}

  // Fallback: inspect document.cookie
  try {
    const match = document.cookie.match(/(?:^|;\s*)appflow_vault=([^;]*)/);
    if (match) {
      const decoded = decodeURIComponent(match[1]);
      try {
        const json = atob(decoded);
        const parsed = JSON.parse(json);
        if (typeof parsed === "object" && parsed !== null) {
          localStorage.setItem("appflow_vault", JSON.stringify(parsed));
          return parsed;
        }
      } catch {}
    }
  } catch {}

  return {};
}

export function setLocalVault(patch: Record<string, string | null>) {
  if (typeof window === "undefined") return;
  try {
    const current = getLocalVault();
    for (const [k, v] of Object.entries(patch)) {
      if (v) {
        current[k] = v;
      } else {
        delete current[k];
      }
    }
    const json = JSON.stringify(current);
    localStorage.setItem("appflow_vault", json);

    try {
      // Safe base64 encoding for browser
      const b64 = btoa(unescape(encodeURIComponent(json)));
      document.cookie = `appflow_vault=${encodeURIComponent(b64)}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {}

    window.dispatchEvent(new CustomEvent("appflow-credentials-updated", { detail: current }));
  } catch {}
}

export function removeKeysFromLocalVault(keys: string[]) {
  if (typeof window === "undefined") return;
  try {
    const current = getLocalVault();
    for (const k of keys) {
      delete current[k];
    }
    const json = JSON.stringify(current);
    localStorage.setItem("appflow_vault", json);

    try {
      const b64 = btoa(unescape(encodeURIComponent(json)));
      document.cookie = `appflow_vault=${encodeURIComponent(b64)}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {}

    window.dispatchEvent(new CustomEvent("appflow-credentials-updated", { detail: current }));
  } catch {}
}

export function getVaultHeaders(): Record<string, string> {
  const vault = getLocalVault();
  if (Object.keys(vault).length === 0) return {};
  return {
    "x-appflow-vault": JSON.stringify(vault),
  };
}
