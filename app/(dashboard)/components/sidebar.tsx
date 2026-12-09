"use client";

import {
  ArrowUpRight,
  HardDrive,
  LayoutDashboard,
  Menu,
  Upload,
  X,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FileUpload } from "./file-upload";
import { usePathname, useRouter } from "next/navigation";
import { useUser } from "@clerk/clerk-react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export const Sidebar = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const path = usePathname();
  const router = useRouter();
  const { user } = useUser();

  const userEmail = user?.primaryEmailAddress?.emailAddress as string;

  const getAllFiles = useQuery(api.fileStorage.getUserFiles, {
    userEmail,
  });

  const currentUser = useQuery(api.user.getUser, {
    email: userEmail,
  });

  const fileCount = getAllFiles?.length ?? 0;
  const progressValue = Math.min(100, (fileCount / 5) * 100);

  const navItemClass = (active: boolean) =>
    active
      ? "flex min-h-[44px] w-full items-center gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors duration-200 cursor-pointer"
      : "flex min-h-[44px] w-full items-center gap-3 rounded-[10px] border border-transparent px-3.5 py-2.5 text-sm font-medium text-[var(--ink-muted)] transition-colors duration-200 hover:bg-[var(--surface)]/70 hover:text-[var(--ink)] cursor-pointer";

  const navigate = (href: string) => {
    setSidebarOpen(false);
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        aria-label={sidebarOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={sidebarOpen}
        onClick={() => setSidebarOpen((prev) => !prev)}
        className="fixed top-2.5 left-4 z-50 grid h-11 w-11 place-items-center rounded-[10px] border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] lg:hidden cursor-pointer"
      >
        {sidebarOpen ? (
          <X size={20} strokeWidth={1.5} />
        ) : (
          <Menu size={20} strokeWidth={1.5} />
        )}
      </button>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#1C1C1A]/20 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col border-r border-[var(--hairline)] bg-[var(--bg)] transition-transform duration-200 ease-out lg:static ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Logo */}
        <div className="flex h-16 items-center border-b border-[var(--hairline)] px-6">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="font-serif text-2xl font-medium tracking-tight text-[var(--ink)] cursor-pointer"
          >
            कागज़
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2 px-4 py-6">
          <FileUpload>
            <Button
              disabled={fileCount >= 5 && currentUser?.upgrade === false}
              className="mb-4 min-h-[44px] w-full justify-start gap-3 px-3.5 text-sm font-medium"
            >
              <Upload size={17} strokeWidth={1.5} />
              <span>Upload PDF</span>
            </Button>
          </FileUpload>

          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className={navItemClass(path === "/dashboard")}
          >
            <LayoutDashboard size={17} strokeWidth={1.5} />
            <span>Documents</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/dashboard/upgrade")}
            className={navItemClass(path === "/dashboard/upgrade")}
          >
            <ArrowUpRight size={17} strokeWidth={1.5} />
            <span>Upgrade</span>
            <span className="ml-auto text-xs font-medium text-[var(--brand)]">
              Pro
            </span>
          </button>
        </nav>

        {/* Storage Progress */}
        {currentUser?.upgrade === false && (
          <div className="space-y-3 border-t border-[var(--hairline)] p-4">
            <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                  <HardDrive size={14} strokeWidth={1.5} />
                  Library
                </span>
                <span className="text-xs font-medium text-[var(--ink)]">
                  {fileCount} / 5 PDFs
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--brand-soft)]">
                <div
                  className="h-full rounded-full bg-[var(--brand)] transition-all duration-300"
                  style={{ width: `${progressValue}%` }}
                />
              </div>

              <p className="mt-2.5 text-xs text-[var(--ink-muted)]">
                {Math.max(0, 5 - fileCount)} upload
                {Math.max(0, 5 - fileCount) !== 1 ? "s" : ""} remaining on free
                plan
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/dashboard/upgrade")}
              className="flex min-h-[44px] w-full items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--brand-soft)] cursor-pointer"
            >
              Upgrade to Pro
            </button>
          </div>
        )}
      </aside>
    </>
  );
};
