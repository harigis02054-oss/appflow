"use client";

import { useState } from "react";
import { Sidebar } from "./Sidebar";
import { NotificationBell } from "./NotificationBell";
import { ThemeToggle } from "./ThemeToggle";
import { DeployLogo } from "./Icons";
import { Menu } from "lucide-react";

export function PageShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)] antialiased font-sans transition-colors duration-150">
      {/* Sidebar (Desktop + Mobile Drawer) */}
      <Sidebar
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Header with Glassmorphism */}
        <header className="h-16 border-b border-slate-200 dark:border-[#222734] bg-white/95 dark:bg-[#0d1017]/95 backdrop-blur-md flex items-center justify-between px-5 sm:px-8 sticky top-0 z-30 transition-colors shadow-xs">
          <div className="flex items-center gap-3.5 min-w-0">
            {/* Hamburger button for mobile (< 1024px) */}
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#181c26] rounded-xl transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Mobile Brand Logo (< 1024px) */}
            <div className="lg:hidden flex items-center shrink-0 mr-1">
              <DeployLogo size={28} />
            </div>

            <div className="min-w-0">
              <h1 className="text-[17px] font-bold text-slate-900 dark:text-white tracking-tight truncate font-sans">
                {title}
              </h1>
              {description && (
                <p className="text-[12px] text-slate-500 dark:text-slate-400 -mt-0.5 truncate hidden sm:block">
                  {description}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle />
            <NotificationBell />
            {actions}
          </div>
        </header>

        {/* Main Content Body */}
        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto animate-fade-in custom-scrollbar">
          {children}
        </main>
      </div>
    </div>
  );
}
