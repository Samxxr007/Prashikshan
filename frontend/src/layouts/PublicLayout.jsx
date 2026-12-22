import { useState } from "react";
import { Link } from "react-router-dom";
import { Bars3Icon } from "@heroicons/react/24/outline";
import { PrashikshanLogo } from "../components/brand/PrashikshanLogo";
import { NavDrawer } from "./NavDrawer";

export default function PublicLayout({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#182230]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link to="/" className="focus-visible:rounded-[6px]">
            <PrashikshanLogo subtitle="Student &amp; Industry Talent Platform" />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium text-[#475569] md:flex"
          >
            <Link to="/login" className="hover:text-[#182230]">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-[#182230]">
              Register
            </Link>
            <Link to="/design-concepts" className="hover:text-[#182230]">
              Design System
            </Link>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <Link
              to="/login"
              className="inline-flex min-h-10 items-center rounded-[6px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#182230] hover:bg-[#F8FAFC]"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="inline-flex min-h-10 items-center rounded-[6px] bg-[#2457D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D46B0]"
            >
              Create account
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[#E2E8F0] text-[#182230] md:hidden"
          >
            <Bars3Icon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <NavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Prashikshan"
      >
        <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
          <Link
            to="/login"
            onClick={() => setDrawerOpen(false)}
            className="rounded-[6px] px-3 py-2.5 text-sm font-medium text-[#182230] hover:bg-[#F7F8FA]"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            onClick={() => setDrawerOpen(false)}
            className="rounded-[6px] px-3 py-2.5 text-sm font-medium text-[#182230] hover:bg-[#F7F8FA]"
          >
            Create account
          </Link>
          <Link
            to="/design-concepts"
            onClick={() => setDrawerOpen(false)}
            className="rounded-[6px] px-3 py-2.5 text-sm font-medium text-[#475569] hover:bg-[#F7F8FA]"
          >
            Design System
          </Link>
        </nav>
      </NavDrawer>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-5 text-xs text-[#475569] sm:flex-row sm:items-center sm:px-6">
          <span>Prashikshan — Verified Student &amp; Industry Talent Platform</span>
          <span>Structured roadmaps, server-graded assessments, auditable pipelines</span>
        </div>
      </footer>
    </div>
  );
}
