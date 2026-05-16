import React, { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { 
  FiHome, 
  FiUsers, 
  FiSettings, 
  FiMenu as FiMenuIcon, 
  FiX, 
  FiSun, 
  FiMoon,
  FiLogOut,
  FiUser,
  FiUserCheck,
  FiCalendar,
  FiFileText,
  FiBarChart2,
  FiActivity,
  FiCamera,
  FiClock,
  FiCoffee,
  FiCheckSquare,
  FiBell,
  FiPackage
} from "react-icons/fi";
import { MdFingerprint, MdAnalytics } from "react-icons/md";

const navByRole = {
  Admin: [
    { to: "/admin", labelKey: "nav.dashboard", icon: FiHome },
    { to: "/admin/students", labelKey: "nav.students", icon: FiUsers },
    { to: "/admin/users", labelKey: "nav.userManagement", icon: FiSettings },
    { to: "/admin/fingerprint-stats", labelKey: "nav.fingerprintStats", icon: MdAnalytics },
    { to: "/admin/menu", labelKey: "nav.dailyMenu", icon: FiCoffee },
    { to: "/admin/reports", labelKey: "nav.reports", icon: FiFileText },
    { to: "/admin/analytics", labelKey: "nav.analytics", icon: FiBarChart2 },
    { to: "/admin/activity", labelKey: "nav.activity", icon: FiActivity },
    { to: "/admin/notifications", labelKey: "nav.notifications", icon: FiBell },
    { to: "/admin/store", labelKey: "nav.store", icon: FiPackage },
  ],
  CafeStaff: [
    { to: "/staff", labelKey: "nav.dashboard", icon: FiHome },
    { to: "/staff/verify", labelKey: "nav.faceVerify", icon: FiUserCheck },
    { to: "/staff/fingerprint-verify", labelKey: "nav.fingerprintVerify", icon: MdFingerprint },
    { to: "/staff/register-special", labelKey: "nav.registerSpecial", icon: FiCalendar },
    { to: "/staff/today", labelKey: "nav.todayServed", icon: FiCheckSquare },
    { to: "/staff/notifications", labelKey: "nav.notifications", icon: FiBell },
    { to: "/staff/store", labelKey: "nav.store", icon: FiPackage },
  ],
  Student: [
    { to: "/student", labelKey: "nav.dashboard", icon: FiHome },
    { to: "/student/meal-status", labelKey: "nav.mealStatus", icon: FiCoffee },
    { to: "/student/face-register", labelKey: "nav.faceRegister", icon: FiCamera },
    { to: "/student/fingerprint-register", labelKey: "nav.fingerprintRegister", icon: MdFingerprint },
    { to: "/student/history", labelKey: "nav.mealHistory", icon: FiClock },
    { to: "/student/menu", labelKey: "nav.todayMenu", icon: FiMenuIcon },
    { to: "/student/notifications", labelKey: "nav.notifications", icon: FiBell },
  ],
};

export const Layout = ({ children, title }) => {
  const { user, logout } = useAuth();
  const { lang, toggle, t } = useLanguage();
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("theme");
    return saved ? saved === "dark" : true;
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [dark]);


  const items = user ? navByRole[user.role] || [] : [];

  return (
    <div className={`min-h-screen ${dark ? "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white" : "bg-gradient-to-br from-blue-50/50 via-white to-slate-50 text-slate-900"} transition-all duration-500`}>
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile Header */}
      <div className={`md:hidden sticky top-0 z-30 ${dark ? "bg-slate-800/95 border-slate-700" : "bg-white/95 border-slate-200"} border-b backdrop-blur-lg`}>
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className={`p-2 rounded-lg transition-all ${dark ? "hover:bg-slate-700 text-slate-300" : "hover:bg-slate-100 text-slate-600"}`}
            >
              {sidebarOpen ? <FiX size={20} /> : <FiMenuIcon size={20} />}
            </button>
            <div>
              <h1 className={`text-sm font-bold ${dark ? "text-slate-50" : "text-slate-900"}`}>
                {t("header.bduCafe")}
              </h1>
              <p className={`text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>
                {t("header.subtitle")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggle}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                dark
                  ? "border-slate-600/70 text-slate-200 hover:bg-slate-700"
                  : "border-slate-300 text-slate-700 hover:bg-slate-100"
              }`}
              aria-label="Toggle language"
              title={lang === "am" ? t("language.english") : t("language.amharic")}
            >
              {lang === "am" ? "EN" : "አማ"}
            </button>
            <button
              onClick={() => setDark((d) => !d)}
              className={`p-2 rounded-lg transition-all ${dark ? "hover:bg-slate-700 text-slate-300" : "hover:bg-slate-100 text-slate-600"}`}
              aria-label="Toggle theme"
            >
              {dark ? <FiSun size={18} /> : <FiMoon size={18} />}
            </button>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`
          fixed md:sticky top-0 h-screen z-50 md:z-auto
          transition-all duration-300 ease-in-out transform
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
          w-64 flex-col
          ${dark ? "bg-slate-800/95 border-r border-slate-700/60" : "bg-white/95 border-r border-slate-200/80"}
          backdrop-blur-xl shadow-2xl md:shadow-xl
          ${sidebarOpen ? "flex" : "hidden md:flex"}
        `}>
          {/* Sidebar Header */}
          <div className={`hidden md:block p-6 border-b ${dark ? "border-slate-700/60" : "border-slate-200/80"}`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${dark ? "bg-gradient-to-br from-blue-500 to-purple-600" : "bg-gradient-to-br from-blue-600 to-purple-700"} text-white`}>
                <FiCoffee size={20} />
              </div>
              <div>
                <h1 className={`text-lg font-bold ${dark ? "text-slate-50" : "text-slate-900"}`}>
                  {t("header.bduCafe")}
                </h1>
                <p className={`text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>
                  {t("header.subtitle")}
                </p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4 space-y-2">
            {items.map((item, index) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 transform hover:scale-[1.02] ${
                      isActive
                        ? dark
                          ? "bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-blue-300 border border-blue-500/30 shadow-lg"
                          : "bg-gradient-to-r from-blue-50 to-purple-50 text-blue-700 border border-blue-200 shadow-md"
                        : dark
                          ? "text-slate-300 hover:bg-slate-700/50 hover:text-slate-50 hover:shadow-md"
                          : "text-slate-700 hover:bg-slate-50 hover:shadow-sm"
                    }`
                  }
                  style={{
                    animationDelay: `${index * 50}ms`,
                    animation: "slideInLeft 0.3s ease-out forwards"
                  }}
                >
                  <Icon 
                    size={18} 
                    className={`transition-transform duration-200 group-hover:scale-110 ${
                      item.to === window.location.pathname ? "text-blue-400" : ""
                    }`}
                  />
                  <span className="truncate">{t(item.labelKey)}</span>
                  {item.to === window.location.pathname && (
                    <div className="ml-auto w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* User Section */}
          <div className={`p-4 border-t ${dark ? "border-slate-700/60" : "border-slate-200/80"}`}>
            <div className={`rounded-xl p-3 ${dark ? "bg-slate-700/50" : "bg-slate-50/80"}`}>
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${dark ? "bg-emerald-500/20 text-emerald-400" : "bg-emerald-100 text-emerald-600"}`}>
                  <FiUser size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold truncate ${dark ? "text-slate-50" : "text-slate-900"}`}>
                    {user?.name}
                  </p>
                  <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${dark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-700"}`}>
                    {user?.role ? t(`role.${user.role}`) : ""}
                  </span>
                </div>
              </div>
              <button
                onClick={logout}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  dark 
                    ? "text-red-400 hover:bg-red-500/10 hover:text-red-300" 
                    : "text-red-600 hover:bg-red-50 hover:text-red-700"
                }`}
              >
                <FiLogOut size={14} />
                {t("action.logout")}
              </button>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className={`flex-1 min-h-screen ${dark ? "bg-slate-900/30" : "bg-slate-50/30"} backdrop-blur-sm`}>
          {/* Desktop Header */}
          <header className="hidden md:flex items-center justify-between px-8 py-6 mb-6">
            <div>
              <h2 className={`text-2xl font-bold ${dark ? "text-white" : "text-slate-900"}`}>{title}</h2>
              <p className={`text-sm ${dark ? "text-slate-400" : "text-slate-600"}`}>
                {t("header.tagline")}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={toggle}
                className={`rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-300 hover:scale-105 ${
                  dark
                    ? "border-slate-600 bg-slate-800/80 text-slate-50 hover:bg-slate-700 hover:border-slate-500"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 shadow-md hover:shadow-lg"
                }`}
                aria-label="Toggle language"
                title={lang === "am" ? t("language.english") : t("language.amharic")}
              >
                {lang === "am" ? "EN" : "አማ"}
              </button>
              <button
                onClick={() => setDark((d) => !d)}
                className={`rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-300 hover:scale-105 ${
                  dark 
                    ? "border-slate-600 bg-slate-800/80 text-slate-50 hover:bg-slate-700 hover:border-slate-500" 
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 shadow-md hover:shadow-lg"
                }`}
              >
                {dark ? <FiSun className="inline mr-2" size={16} /> : <FiMoon className="inline mr-2" size={16} />}
                {dark ? t("theme.light") : t("theme.dark")}
              </button>
              <Link
                to="/login"
                className={`text-sm font-semibold transition hover:scale-105 ${
                  dark ? "text-slate-300 hover:text-slate-50" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t("action.backToLogin")}
              </Link>
            </div>
          </header>

          {/* Mobile Title */}
          <div className="md:hidden px-4 py-4">
            <h2 className={`text-lg font-bold ${dark ? "text-white" : "text-slate-900"}`}>{title}</h2>
          </div>

          <div className="px-4 md:px-8 pb-8 space-y-6">
            {children}
          </div>
        </main>
      </div>

      <style jsx>{`
        @keyframes slideInLeft {
          from {
            opacity: 0;
            transform: translateX(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
};

