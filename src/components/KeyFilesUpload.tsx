"use client";

import { useState } from "react";
import { getVaultHeaders, setLocalVault } from "@/lib/credentials/client-vault";

interface UploadResult {
  name: string;
  ok: boolean;
  message: string;
}

export function KeyFilesUpload({ onSaved }: { onSaved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<UploadResult[]>([]);

  async function upload(input: HTMLInputElement) {
    if (!input.files?.length) return;
    const body = new FormData();
    for (const file of input.files) body.append("files", file);
    input.value = "";
    setBusy(true);
    setError(null);
    setResults([]);
    try {
      const res = await fetch("/api/credentials/files", { method: "POST", headers: getVaultHeaders(), body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setLocalVault(data.vault);
      setResults(data.results);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="light-card p-6 mb-6">
      <label htmlFor="key-files" className="block text-[14px] font-bold text-slate-900 dark:text-slate-100">
        Add key files
      </label>
      <p id="key-files-help" className="text-[12.5px] text-slate-600 dark:text-slate-400 mt-1 mb-3">
        Choose all your key files at once, with any names: Google Play JSON or .p12, Apple .p8, Android keystore, iOS
        provisioning profiles. AppFlow checks what is inside each file and puts it in the right place.
      </p>
      <input
        id="key-files"
        type="file"
        multiple
        disabled={busy}
        aria-describedby="key-files-help"
        onChange={(e) => upload(e.currentTarget)}
        className="block w-full text-[12.5px] text-slate-700 dark:text-slate-300 file:mr-3 file:px-3.5 file:py-2 file:rounded-xl file:border-0 file:bg-[#0071E3] file:text-white file:font-medium file:cursor-pointer"
      />
      <div aria-live="polite" className="mt-3 space-y-1.5 text-[12.5px]">
        {busy && <p className="text-slate-500 dark:text-slate-400">Checking files…</p>}
        {error && <p className="text-rose-600 dark:text-rose-400">{error}</p>}
        {results.map((r, i) => (
          <p key={i} className="text-slate-700 dark:text-slate-300">
            <span aria-hidden className={r.ok ? "text-emerald-600" : "text-amber-600"}>{r.ok ? "✓ " : "! "}</span>
            <span className="mono font-semibold">{r.name}</span>: {r.message}
          </p>
        ))}
      </div>
    </section>
  );
}
