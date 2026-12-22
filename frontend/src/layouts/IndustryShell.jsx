import { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRightStartOnRectangleIcon,
  Bars3Icon,
  BellIcon,
  BriefcaseIcon,
  BuildingOffice2Icon,
  ChartBarSquareIcon,
  ClipboardDocumentCheckIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { PrashikshanLogo } from "../components/brand/PrashikshanLogo";
import { Button, Dialog, EmptyState } from "../components/ui";
import apiClient from "../lib/apiClient";
import { useAuth } from "../lib/authContext";
import { NavDrawer } from "./NavDrawer";

const NAV_ITEMS = [
  { name: "Overview", path: "/industry/dashboard", icon: ChartBarSquareIcon },
  {
    name: "Opportunities",
    path: "/industry/opportunities",
    aliases: ["/industry/post", "/industry/view", "/industry/project"],
    icon: BriefcaseIcon,
  },
  {
    name: "Applicants",
    path: "/industry/applicants",
    matchRegex: /^\/industry\/opportunities\/[^/]+\/applications/,
    icon: ClipboardDocumentCheckIcon,
  },
  {
    name: "Talent Discovery",
    path: "/industry/talent",
    aliases: ["/industry/students"],
    icon: UsersIcon,
  },
  { name: "Company Profile", path: "/industry/profile", icon: BuildingOffice2Icon },
];

function isNavItemActive(item, pathname) {
  if (pathname === item.path) return true;
  if (item.aliases?.includes(pathname)) return true;
  if (item.matchRegex?.test(pathname)) return true;
  return false;
}

export default function IndustryShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCountState, setUnreadCountState] = useState(null);
  const [notifLoading, setNotifLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    setNotifLoading(true);
    try {
      const { data } = await apiClient.get("/notifications");
      const list = Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data?.notifications)
        ? data.notifications
        : [];
      setNotifications(list);
      setUnreadCountState(
        typeof data?.unreadCount === "number"
          ? data.unreadCount
          : list.filter((n) => !n.readAt).length
      );
    } catch {
      // Non-blocking in header
    } finally {
      setNotifLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  async function handleMarkRead(id) {
    try {
      await apiClient.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, readAt: new Date().toISOString() } : n
        )
      );
      setUnreadCountState((prev) =>
        typeof prev === "number" ? Math.max(0, prev - 1) : null
      );
    } catch {
      // Ignore transient errors
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const unreadCount =
    typeof unreadCountState === "number"
      ? unreadCountState
      : notifications.filter((n) => !n.readAt).length;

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
                const isActive = isNavItemActive(item, location.pathname);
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

          <div className="flex shrink-0 items-center gap-2.5">
            <span className="hidden text-xs font-medium text-[#475569] lg:inline">
              {user?.name || "Recruiter"}
            </span>
            <button
              type="button"
              onClick={() => {
                setNotifOpen(true);
                loadNotifications();
              }}
              aria-label={
                unreadCount > 0
                  ? `Notifications (${unreadCount} unread)`
                  : "Notifications"
              }
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC] hover:text-[#182230]"
            >
              <BellIcon className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2457D6] px-1 tabular-nums text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              ) : null}
            </button>
            <Link
              to="/industry/post"
              className="hidden min-h-9 items-center rounded-[6px] bg-[#2457D6] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D46B0] sm:inline-flex"
            >
              New opportunity
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#182230] ui-transition hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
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
            const isActive = isNavItemActive(item, location.pathname);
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

      <Dialog
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Notifications"
        description="Applicant submissions and company verification updates"
      >
        {notifLoading ? (
          <p className="text-sm text-[#475569]">Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={BellIcon}
            title="No notifications yet"
            description="New applications and employer verification alerts will appear here."
          />
        ) : (
          <ul className="divide-y divide-[#E2E8F0]">
            {notifications.map((item) => (
              <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#182230]">
                      {item.title}
                    </p>
                    {item.body ? (
                      <p className="mt-0.5 text-xs text-[#475569]">
                        {item.body}
                      </p>
                    ) : null}
                  </div>
                  {!item.readAt ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleMarkRead(item.id)}
                    >
                      Mark read
                    </Button>
                  ) : (
                    <span className="text-xs text-[#64748B]">Read</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Dialog>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
