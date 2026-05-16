import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";

const quickUsers = [
  { role: "Admin", email: "admin@bdu.edu", password: "Admin@123" },
  { role: "CafeStaff", email: "staff@bdu.edu", password: "Staff@123" },
  { role: "Student", email: "student@bdu.edu", password: "Student@123" },
];

export const Login = () => {
  const { login, loading } = useAuth();
  const { lang, toggle, t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem("theme");
    return saved ? saved === "dark" : true;
  });

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains("dark"));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
    } catch (err) {
      console.error("Login error:", err);
      let errorMsg = t("login.failed");
      if (err?.response?.data?.message) {
        errorMsg = err.response.data.message;
      } else if (err?.message) {
        errorMsg = err.message;
      } else if (err?.code === "ERR_NETWORK") {
        errorMsg = "Cannot connect to server. Please make sure the backend is running on port 5000.";
      }
      setError(errorMsg);
    }
  };

  const fillQuick = (q) => {
    setEmail(q.email);
    setPassword(q.password);
  };

  return (
    <div className={`min-h-screen flex items-center justify-center px-4 ${isDark ? "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" : "bg-gradient-to-br from-slate-50 via-white to-slate-100"}`}>
      <div className="max-w-5xl w-full grid md:grid-cols-2 gap-8 items-center">
        <div className={`space-y-4 ${isDark ? "text-slate-50" : "text-slate-800"}`}>
          <div className="flex items-center justify-end">
            <button
              onClick={toggle}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                isDark
                  ? "border-slate-600/70 text-slate-200 hover:bg-slate-800"
                  : "border-slate-300 text-slate-700 hover:bg-slate-100"
              }`}
              aria-label="Toggle language"
              title={lang === "am" ? t("language.english") : t("language.amharic")}
            >
              {lang === "am" ? "EN" : "አማ"}
            </button>
          </div>
          <h1 className={`text-3xl font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {t("app.name.long")}
            <span className={`block text-2xl mt-1 ${isDark ? "text-primary-400" : "text-primary-600"}`}>
              {t("app.subtitle")}
            </span>
          </h1>
          <p className={`text-sm ${isDark ? "text-slate-100" : "text-slate-600"}`}>
            This is a secure sign-in page for all user roles. Use the example accounts below to view the Admin, Cafe Staff, and Student dashboards.
          </p>
          <div className="glass-panel rounded-2xl p-3 text-xs space-y-2">
            <p className={`mb-1 font-semibold ${isDark ? "text-slate-50" : "text-slate-600"}`}>{t("login.quickAccounts")}</p>
            <div className="flex flex-wrap gap-2">
              {quickUsers.map((q) => (
                <button
                  key={q.role}
                  onClick={() => fillQuick(q)}
                  className={`px-3 py-1 rounded-full border text-[11px] transition ${isDark ? "border-slate-700/50 text-slate-50 hover:bg-slate-800" : "border-slate-300 text-slate-700 hover:bg-slate-100"}`}
                >
                  {t(`role.${q.role}`)}
                </button>
              ))}
            </div>
            <ul className={`mt-2 space-y-1 text-[11px] ${isDark ? "text-slate-100" : "text-slate-600"}`}>
              {quickUsers.map((q) => (
                <li key={q.email}>
                  <span className={isDark ? "text-slate-50" : "text-slate-700"}>{t(`role.${q.role}`)}:</span>{" "}
                  {q.email} / {q.password}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="glass-panel rounded-2xl p-6 space-y-4"
        >
          <h2 className={`text-lg font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>{t("login.title")}</h2>
          {error && (
            <div className={`text-xs rounded-lg px-3 py-2 ${isDark ? "text-red-400 bg-red-950/40 border border-red-900/60" : "text-red-600 bg-red-50 border border-red-200"}`}>
              {error}
            </div>
          )}
          <div className="space-y-1 text-sm">
            <label className={isDark ? "text-slate-100" : "text-slate-700"}>{t("login.email")}</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@bdu.edu"
              required
            />
          </div>
          <div className="space-y-1 text-sm">
            <label className={isDark ? "text-slate-100" : "text-slate-700"}>{t("login.password")}</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full mt-2"
          >
            {loading ? t("login.signingIn") : t("login.signIn")}
          </button>
          <p className={`text-[11px] mt-2 ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {t("login.help")} {t("login.roleMap")}
          </p>
        </form>
      </div>
    </div>
  );
};

