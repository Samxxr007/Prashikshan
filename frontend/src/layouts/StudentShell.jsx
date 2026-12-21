import { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AcademicCapIcon,
  AdjustmentsHorizontalIcon,
  ArrowRightStartOnRectangleIcon,
  Bars3Icon,
  BellIcon,
  BookmarkIcon,
  BriefcaseIcon,
  ClipboardDocumentCheckIcon,
  HomeIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import { PrashikshanLogo } from "../components/brand/PrashikshanLogo";
import { Button, Dialog, EmptyState } from "../components/ui";
import apiClient from "../lib/apiClient";
import { useAuth } from "../lib/authContext";
import { NavDrawer } from "./NavDrawer";

const NAV_ITEMS = [
  { name: "Dashboard", path: "/dashboard", icon: HomeIcon },
  {
    name: "Opportunities",
    path: "/student/opportunities",
    aliases: ["/projects"],
    prefix: "/student/opportunities",
    icon: BriefcaseIcon,
  },
  {
    name: "Applications",
    path: "/student/applications",
    icon: ClipboardDocumentCheckIcon,
  },
  { name: "Saved", path: "/student/saved", icon: BookmarkIcon },
  {
    name: "Recommendations",
    path: "/recommendations",
    aliases: ["/student/recommend"],
    icon: AdjustmentsHorizontalIcon,
  },
  {
    name: "Learning & Tests",
    path: "/learning",
    aliases: ["/student/gemini", "/gemini-hub"],
    icon: AcademicCapIcon,
  },
  {
    name: "Profile & Resume",
    path: "/student/profile",
    aliases: ["/dashboard/profile", "/student/view"],
    icon: UserCircleIcon,
  },
];

function isNavItemActive(item, pathname) {
  if (pathname === item.path) return true;
  if (item.aliases?.includes(pathname)) return true;
  if (item.prefix && pathname.startsWith(`${item.prefix}/`)) return true;
  return false;
}

export default function StudentShell() {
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
      // Ignore transient error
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
  const activeItem =
    NAV_ITEMS.find((item) => isNavItemActive(item, location.pathname)) ||
    NAV_ITEMS[0];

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
              const isActive = isNavItemActive(item, location.pathname);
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
              className="flex min-h-9 w-full items-center justify-center gap-2 rounded-[6px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#182230] ui-transition hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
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
            description="Application updates and platform alerts"
          >
            {notifLoading ? (
              <p className="text-sm text-[#475569]">Loading notifications...</p>
            ) : notifications.length === 0 ? (
              <EmptyState
                icon={BellIcon}
                title="No notifications yet"
                description="Status changes on your applications will appear here."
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

          <main className="min-w-0 flex-1 p-4 sm:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
