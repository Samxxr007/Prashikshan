import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AcademicCapIcon,
  AdjustmentsHorizontalIcon,
  ArrowRightStartOnRectangleIcon,
  Bars3Icon,
  BellIcon,
  BriefcaseIcon,
  HomeIcon,
  UserCircleIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { PrashikshanLogo } from "../components/brand/PrashikshanLogo";
import { useAuth } from "../lib/authContext";
import { NavDrawer } from "./NavDrawer";

const NAV_ITEMS = [
  { name: "Overview", path: "/dashboard", icon: HomeIcon },
  { name: "Opportunities", path: "/projects", icon: BriefcaseIcon },
  { name: "Recommendations", path: "/student/recommend", icon: AdjustmentsHorizontalIcon },
  { name: "Learning & Tests", path: "/student/gemini", icon: AcademicCapIcon },
  { name: "Public Profile", path: "/student/view", icon: UserIcon },
  { name: "Profile & Resume", path: "/student/profile", icon: UserCircleIcon },
];

export default function StudentShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const activeItem =
    NAV_ITEMS.find((item) => location.pathname === item.path) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#182230]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <aside
          aria-label="Student sidebar"
          className="hidden w-60 shrink-0 border-r border-[#E2E8F0] bg-white lg:flex lg:flex-col"
        >
          <div className="border-b border-[#E2E8F0] px-5 py-4">
            <Link to="/dashboard" className="focus-visible:rounded-[6px]">
              <PrashikshanLogo subtitle="Student Workspace" />
            </Link>
          </div>

          <nav aria-label="Student navigation" className="flex-1 space-y-1 p-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-[6px] px-3 py-2.5 text-sm font-medium ui-transition ${
                    isActive
                      ? "bg-[#EFF6FF] font-semibold text-[#2457D6]"
                      : "text-[#475569] hover:bg-[#F7F8FA] hover:text-[#182230]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-[#E2E8F0] p-4">
            <div className="mb-3 min-w-0">
              <p className="truncate text-sm font-semibold text-[#182230]">
                {user?.name || "Student"}
              </p>
              <p className="truncate text-xs text-[#475569]">
                {user?.email || "Learner account"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-9 w-full items-center justify-center gap-2 rounded-[6px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#182230] ui-transition hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#B91C1C]"
            >
              <ArrowRightStartOnRectangleIcon
                className="h-4 w-4"
                aria-hidden="true"
              />
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 py-3 lg:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open student navigation"
                aria-expanded={drawerOpen}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border border-[#E2E8F0] text-[#182230] lg:hidden"
              >
                <Bars3Icon className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <p className="truncate font-display text-base font-bold tracking-[-0.015em] text-[#182230]">
                  {activeItem.name}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/dashboard"
                aria-label="Notifications"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC] hover:text-[#182230]"
              >
                <BellIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#182230] hover:bg-[#F8FAFC] lg:hidden"
              >
                <ArrowRightStartOnRectangleIcon
                  className="h-4 w-4"
                  aria-hidden="true"
                />
                <span>Sign out</span>
              </button>
            </div>
          </header>

          <NavDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            title="Student Workspace"
          >
            <nav aria-label="Student mobile navigation" className="space-y-1">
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

          <main className="min-w-0 flex-1 p-4 sm:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
