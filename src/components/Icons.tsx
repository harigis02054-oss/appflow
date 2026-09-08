import React from "react";

export function GooglePlayIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="shrink-0">
      <path d="M3 20.5v-17l14.5 8.5L3 20.5z" fill="#00C853" />
      <path d="M3 3.5l10.5 10.5-3.5 3.5L3 3.5z" fill="#00E676" />
      <path d="M13.5 14l4 2.5-14.5 8.5 10.5-11z" fill="#FFD600" />
      <path d="M17.5 16.5l3.5-2-3.5-2-4 3.5 4 0.5z" fill="#FF1744" />
    </svg>
  );
}

export function AppStoreIcon({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`}>
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.09c.66-.8 1.11-1.92.99-3.04-.96.04-2.12.64-2.8 1.44-.61.71-1.14 1.86-1 2.97 1.07.08 2.15-.56 2.81-1.37z"/>
    </svg>
  );
}

export function GitHubIcon({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`}>
      <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

export function SupabaseIcon({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`}>
      <path
        d="M13.35 21a.75.75 0 01-.7-.49l-2.8-7.7a.75.75 0 01.7-.99h7.45a.75.75 0 01.62 1.18l-4.5 7.5a.75.75 0 01-.77.5z"
        fill="#3ECF8E"
      />
      <path
        d="M10.65 3a.75.75 0 01.7.49l2.8 7.7a.75.75 0 01-.7.99H6a.75.75 0 01-.62-1.18l4.5-7.5a.75.75 0 01.77-.5z"
        fill="#3ECF8E"
        fillOpacity="0.7"
      />
    </svg>
  );
}

export function DeployLogo({ size = 32 }: { size?: number }) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: "9px",
          background: "linear-gradient(135deg, #00C853 0%, #4285F4 50%, #0071E3 100%)",
          boxShadow: "0 3px 12px rgba(66, 133, 244, 0.35)",
        }}
        className="flex items-center justify-center shrink-0"
      >
        <svg
          width={size * 0.58}
          height={size * 0.58}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.71.19-1.81-.47-2.47l-2.06-2.06c-.66-.66-1.76-1.18-2.47-.47z" />
          <path d="M12 15l-3-3 7.5-7.5c1.47-1.47 3.53-1 4.5.5s.5 3.03-.97 4.5L12 15z" />
          <path d="M9 18l3 3" />
          <circle cx="16" cy="8" r="1" fill="#ffffff" />
        </svg>
      </div>
      <span className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-none font-sans">
        App<span className="text-gradient-brand">Flow</span>
      </span>
    </div>
  );
}
