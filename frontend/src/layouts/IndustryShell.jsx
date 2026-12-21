import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRightStartOnRectangleIcon,
  Bars3Icon,
  BriefcaseIcon,
  BuildingOffice2Icon,
  ChartBarSquareIcon,
  PlusCircleIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { PrashikshanLogo } from "../components/brand/PrashikshanLogo";
import { useAuth } from "../lib/authContext";
import { NavDrawer } from "./NavDrawer";

const NAV_ITEMS = [
  { name: "Overview", path: "/industry/dashboard", icon: ChartBarSquareIcon },
  { name: "Opportunities", path: "/industry/view", icon: BriefcaseIcon },
  { name: "Post Opportunity", path: "/industry/project", icon: PlusCircleIcon },
  { name: "Talent Discovery", path: "/industry/students", icon: UsersIcon },
  { name: "Company Profile", path: "/industry/profile", icon: BuildingOffice2Icon },
];

export default function IndustryShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#182230]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 md:gap-6">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open industry navigation"
              aria-expanded={drawerOpen}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border border-[#E2E8F0] text-[#182230] md:hidden"
            >
              <Bars3Icon className="h-5 w-5" aria-hidden="true" />
            </button>
            <Link to="/industry/dashboard" className="focus-visible:rounded-[6px]">
              <PrashikshanLogo subtitle="Industry Recruitment" />
            </Link>

            <nav
              aria-label="Industry workspace navigation"
              className="hidden items-center gap-1 md:flex"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-2 text-sm font-medium ui-transition ${
                      isActive
                        ? "bg-[#EFF6FF] font-semibold text-[#2457D6]"
                        : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#182230]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden text-xs font-medium text-[#475569] lg:inline">
              {user?.name || "Recruiter"}
            </span>
            <Link
              to="/industry/project"
              className="hidden min-h-9 items-center rounded-[6px] bg-[#2457D6] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D46B0] sm:inline-flex"
            >
              New opportunity
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#182230] ui-transition hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#B91C1C]"
            >
              <ArrowRightStartOnRectangleIcon
                className="h-4 w-4"
                aria-hidden="true"
              />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <NavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Industry Recruitment"
      >
        <nav aria-label="Industry mobile navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setDrawerOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-[6px] px-3 py-2 text-sm font-medium ${
                  isActive
                    ? "bg-[#EFF6FF] font-semibold text-[#2457D6]"
                    : "text-[#475569] hover:bg-[#F7F8FA]"
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-6 border-t border-[#E2E8F0] pt-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
          >
            <ArrowRightStartOnRectangleIcon
              className="h-4 w-4"
              aria-hidden="true"
            />
            <span>Sign out</span>
          </button>
        </div>
      </NavDrawer>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
