import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, Package, ShoppingBag, Tag, Leaf, LogOut, Menu, X,
  MessageSquare, Users, FlaskConical, Settings, Bell, BellOff, BarChart2,
  ShieldCheck, ChevronDown, TrendingUp, CalendarDays, CalendarRange, UserCheck, Shield, ClipboardList,
  Activity, Code2, Truck,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useOrderNotifications } from "@/hooks/useOrderNotifications";
import { getAdminRole, getAdminUsername, initAdminHeaders } from "./AdminLogin";

type NavItem = {
  type: "item";
  href: string;
  label: string;
  icon: React.ElementType;
  roles: string[];
  badge?: boolean;
};

type NavGroup = {
  type: "group";
  label: string;
  icon: React.ElementType;
  roles: string[];
  children: { href: string; label: string; icon: React.ElementType }[];
};

const ALL_NAV: (NavItem | NavGroup)[] = [
  { type: "item",  href: "/admin",            label: "Dashboard",   icon: LayoutDashboard, roles: ["owner", "manager", "staff"] },
  { type: "item",  href: "/admin/analytics", label: "Analytics",   icon: Activity,        roles: ["owner", "manager"] },
  { type: "item",  href: "/admin/products",  label: "Products",    icon: Package,         roles: ["owner", "manager"] },
  { type: "item",  href: "/admin/orders",    label: "Orders",      icon: ShoppingBag,     roles: ["owner", "manager", "staff"], badge: true },
  { type: "item",  href: "/admin/customers", label: "Customers",   icon: Users,           roles: ["owner", "manager"] },
  { type: "item",  href: "/admin/lab-reports", label: "Lab Reports", icon: FlaskConical,  roles: ["owner", "manager"] },
  { type: "item",  href: "/admin/offers",    label: "Offers",      icon: Tag,             roles: ["owner", "manager"] },
  { type: "item",  href: "/admin/reviews",   label: "Reviews",     icon: MessageSquare,   roles: ["owner", "manager"] },
  {
    type: "group",
    label: "Sales Report",
    icon: BarChart2,
    roles: ["owner", "manager"],
    children: [
      { href: "/admin/sales?tab=overview",   label: "Overview",       icon: TrendingUp },
      { href: "/admin/sales?tab=daywise",     label: "Day Wise",       icon: CalendarDays },
      { href: "/admin/sales?tab=monthly",    label: "Monthly",        icon: CalendarRange },
      { href: "/admin/sales?tab=customers",  label: "Top Customers",  icon: UserCheck },
    ],
  },
  {
    type: "group",
    label: "Team",
    icon: ShieldCheck,
    roles: ["owner"],
    children: [
      { href: "/admin/roles",      label: "Roles",       icon: Shield },
      { href: "/admin/users",      label: "Admin Users", icon: Users },
      { href: "/admin/audit-logs", label: "Audit Logs",  icon: ClipboardList },
    ],
  },
  {
    type: "group",
    label: "Developer",
    icon: Code2,
    roles: ["owner"],
    children: [
      { href: "/admin/api-docs", label: "API Docs",  icon: Code2 },
      { href: "/admin/fship",    label: "Fship API", icon: Truck },
    ],
  },
  { type: "item",  href: "/admin/settings",  label: "Settings",    icon: Settings,        roles: ["owner", "manager"] },
];

const ROLE_LABELS: Record<string, { label: string; color: string }> = {
  owner:   { label: "Owner",   color: "text-yellow-400 bg-yellow-400/10" },
  manager: { label: "Manager", color: "text-blue-400 bg-blue-400/10" },
  staff:   { label: "Staff",   color: "text-green-400 bg-green-400/10" },
};

function isGroupActive(group: NavGroup, location: string) {
  const path = location.split("?")[0];
  return group.children.some((c) => c.href.split("?")[0] === path);
}

export default function AdminLayout({ children, onLogout }: { children: React.ReactNode; onLogout?: () => void }) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { permission, requestPermission, newOrderCount, clearCount } = useOrderNotifications();
  const role = getAdminRole();
  const username = getAdminUsername();

  useEffect(() => { initAdminHeaders(); }, []);
  const roleInfo = ROLE_LABELS[role] || ROLE_LABELS.staff;

  const navItems = ALL_NAV.filter((item) => item.roles.includes(role));

  const getDefaultOpen = () => {
    const open: Record<string, boolean> = {};
    navItems.forEach((item) => {
      if (item.type === "group" && isGroupActive(item, location)) {
        open[item.label] = true;
      }
    });
    return open;
  };

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(getDefaultOpen);

  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      navItems.forEach((item) => {
        if (item.type === "group" && isGroupActive(item, location)) {
          next[item.label] = true;
        }
      });
      return next;
    });
  }, [location]);

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="min-h-screen bg-dark-green flex">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-green-900 flex flex-col shadow-2xl transition-transform duration-300 ${
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      } lg:relative lg:translate-x-0`}>
        {/* Logo */}
        <div className="px-6 py-6 border-b border-green-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-yellow-400 flex items-center justify-center">
              <Leaf className="w-5 h-5 text-dark-green" />
            </div>
            <div>
              <div className="text-white font-bold text-lg leading-none">Milk Crop</div>
              <div className="text-yellow-400 text-xs tracking-widest">ADMIN PANEL</div>
            </div>
          </div>
        </div>

        {/* Logged-in user info */}
        <div className="px-4 pt-4 pb-2">
          <div className="flex items-center gap-2.5 bg-green-800/60 rounded-xl px-3 py-2.5">
            <div className="w-8 h-8 rounded-full bg-yellow-400/20 flex items-center justify-center flex-shrink-0">
              <span className="text-yellow-300 text-sm font-bold uppercase">{username.charAt(0) || "A"}</span>
            </div>
            <div className="min-w-0">
              <div className="text-white text-sm font-semibold truncate">{username}</div>
              <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${roleInfo.color}`}>{roleInfo.label}</span>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-4 py-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            if (item.type === "item") {
              const isActive = location === item.href || (item.href !== "/admin" && location.split("?")[0].startsWith(item.href));
              const isOrders = item.href === "/admin/orders";
              return (
                <Link href={item.href} key={item.href}>
                  <button
                    data-testid={`link-admin-${item.label.toLowerCase()}`}
                    onClick={() => { closeSidebar(); if (isOrders) clearCount(); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                      isActive
                        ? "bg-yellow-400 text-gray-900 shadow-md"
                        : "text-green-200 hover:bg-green-800 hover:text-white"
                    }`}
                  >
                    <item.icon className="w-5 h-5 flex-shrink-0" />
                    <span className="flex-1 text-left">{item.label}</span>
                    {isOrders && newOrderCount > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center leading-none">
                        {newOrderCount > 99 ? "99+" : newOrderCount}
                      </span>
                    )}
                  </button>
                </Link>
              );
            }

            /* Group item */
            const group = item as NavGroup;
            const isGroupOpen = !!openGroups[group.label];
            const groupActive = isGroupActive(group, location);

            return (
              <div key={group.label}>
                {/* Group header button */}
                <button
                  onClick={() => toggleGroup(group.label)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                    groupActive && !isGroupOpen
                      ? "bg-yellow-400/20 text-yellow-300"
                      : "text-green-200 hover:bg-green-800 hover:text-white"
                  }`}
                >
                  <group.icon className="w-5 h-5 flex-shrink-0" />
                  <span className="flex-1 text-left">{group.label}</span>
                  <ChevronDown className={`w-4 h-4 flex-shrink-0 opacity-60 transition-transform duration-200 ${isGroupOpen ? "rotate-180" : ""}`} />
                </button>

                {/* Children */}
                {isGroupOpen && (
                  <div className="ml-3 mt-0.5 mb-1 pl-3 border-l-2 border-green-700/60 space-y-0.5">
                    {group.children.map((child) => {
                      const childPath = child.href.split("?")[0];
                      const childTab = new URLSearchParams(child.href.split("?")[1] ?? "").get("tab");
                      const locPath = location.split("?")[0];
                      const locTab = new URLSearchParams(location.split("?")[1] ?? "").get("tab");
                      const isChildActive = locPath === childPath && (!childTab || locTab === childTab);

                      return (
                        <Link href={child.href} key={child.href}>
                          <button
                            onClick={closeSidebar}
                            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                              isChildActive
                                ? "bg-yellow-400 text-gray-900 shadow-sm"
                                : "text-green-300 hover:bg-green-800 hover:text-white"
                            }`}
                          >
                            <child.icon className="w-4 h-4 flex-shrink-0" />
                            <span>{child.label}</span>
                          </button>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Notification permission strip */}
        {permission === "default" && (
          <div className="mx-4 mb-4 bg-yellow-400/10 border border-yellow-400/30 rounded-xl p-3">
            <p className="text-yellow-300 text-xs font-semibold mb-2 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5" /> Enable order alerts
            </p>
            <button
              onClick={requestPermission}
              className="w-full py-1.5 rounded-lg bg-yellow-400 text-dark-green text-xs font-bold hover:bg-yellow-300 transition-colors"
            >
              Allow notifications
            </button>
          </div>
        )}

        {permission === "denied" && (
          <div className="mx-4 mb-4 bg-red-900/30 border border-red-700/40 rounded-xl p-3 flex items-start gap-2">
            <BellOff className="w-3.5 h-3.5 text-red-400 mt-0.5 flex-shrink-0" />
            <p className="text-red-300 text-xs leading-snug">
              Desktop alerts blocked. Enable them in browser settings.
            </p>
          </div>
        )}

        {/* Back to site + Logout */}
        <div className="px-4 pb-6 space-y-1">
          <Link href="/">
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-green-300 hover:bg-green-800 hover:text-white transition-all">
              <LogOut className="w-5 h-5" />
              Back to Store
            </button>
          </Link>
          {onLogout && (
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-red-400 hover:bg-red-900/40 hover:text-red-300 transition-all"
            >
              <LogOut className="w-5 h-5" />
              Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        {/* Mobile header */}
        <div className="lg:hidden flex items-center justify-between px-4 py-4 bg-green-900 border-b border-green-800">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-white p-2 relative">
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            {!sidebarOpen && newOrderCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {newOrderCount > 99 ? "99+" : newOrderCount}
              </span>
            )}
          </button>
          <div className="text-white font-bold">Admin Panel</div>
          <div className="w-10" />
        </div>

        {/* Page content */}
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
