import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../../components/Layout.jsx";
import { StatCard } from "../../components/Cards.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { API } from "../../services/api.js";
import { MdFingerprint, MdSchool, MdFace } from "react-icons/md";
import { FiActivity, FiUsers, FiCoffee, FiCheckCircle, FiPackage } from "react-icons/fi";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";

export const AdminDashboard = () => {
  const navigate = useNavigate();
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);

  const [stats, setStats] = useState({
    totalMeals: 0,
    activeCafeStudents: 0,
    fingerprintRegisteredStudents: 0,
    faceRegisteredStudents: 0,
    todayVerifications: 0,
    staffCount: 0,
  });
  const [recentMeals, setRecentMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [systemHealth, setSystemHealth] = useState({
    api: "online",
    database: "connected",
    responseTime: "—",
  });

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      const t0 = performance.now();
      const [dashRes, mealsRes, healthRes] = await Promise.all([
        API.get("/admin/dashboard").catch(() => ({ data: {} })),
        API.get("/admin/meal-records/today").catch(() => ({ data: { meals: [] } })),
        API.get("/health").catch(() => ({ data: {} })),
      ]);
      const apiMs = Math.round(performance.now() - t0);

      const d = dashRes.data || {};
      setStats({
        totalMeals: d.todayMeals ?? 0,
        activeCafeStudents: d.activeCafeStudents ?? 0,
        fingerprintRegisteredStudents: d.fingerprintRegisteredStudents ?? 0,
        faceRegisteredStudents: d.faceRegisteredStudents ?? 0,
        todayVerifications: d.todayVerifications ?? 0,
        staffCount: d.staffCount ?? 0,
      });

      const meals = mealsRes.data?.meals || [];
      const formattedMeals = meals.slice(0, 8).map((m) => ({
        student: m.studentId?.name || m.studentName || "—",
        mealType: m.mealType || "—",
        date: new Date(m.verificationTime || m.createdAt || m.date).toLocaleString([], {
          dateStyle: "short",
          timeStyle: "short",
        }),
        method: m.verificationMethod || m.method || "—",
      }));
      setRecentMeals(
        formattedMeals.length > 0
          ? formattedMeals
          : [{ student: L("No meals yet", "እስካሁን ምግቦች የሉም"), mealType: "—", date: "—", method: "—" }]
      );

      setSystemHealth({
        api: healthRes.data?.status === "ok" ? "online" : "offline",
        database: healthRes.data?.database === "connected" ? "connected" : "disconnected",
        responseTime: `~${apiMs}ms`,
      });
    } catch (err) {
      console.error("Dashboard data fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title={L("Admin Dashboard", "የአስተዳዳሪ እይታ")}>
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <StatCard
          label={L("Total meals today", "ዛሬ ጠቅላላ ምግቦች")}
          value={String(stats.totalMeals)}
          trend={L("meals served", "የተቀረቡ ምግቦች")}
        />
        <StatCard
          label={L("Active cafe students", "ንቁ የካፌ ተማሪዎች")}
          value={String(stats.activeCafeStudents)}
          trend={L("eligible students", "የሚያገለግሉ ተማሪዎች")}
        />
        <StatCard
          label={L("Today's verifications", "የዛሬ ማረጋገጫዎች")}
          value={String(stats.todayVerifications)}
          trend={L("fingerprint + face", "ጣት አሻራ + ፊት")}
        />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className={`p-4 rounded-xl ${isDark ? "bg-slate-800" : "bg-white"} shadow-sm`}>
          <div className="flex items-center gap-2 mb-2">
            <MdFingerprint className="w-5 h-5 text-purple-500" />
            <span className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>{L("Fingerprints", "ጣት አሻራ")}</span>
          </div>
          <p className="text-2xl font-bold text-purple-600">{stats.fingerprintRegisteredStudents}</p>
          <p className="text-xs text-slate-500">{L("students registered", "የተመዘገቡ ተማሪዎች")}</p>
        </div>
        <div className={`p-4 rounded-xl ${isDark ? "bg-slate-800" : "bg-white"} shadow-sm`}>
          <div className="flex items-center gap-2 mb-2">
            <MdFace className="w-5 h-5 text-orange-500" />
            <span className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>{L("Face", "ፊት")}</span>
          </div>
          <p className="text-2xl font-bold text-orange-600">{stats.faceRegisteredStudents}</p>
          <p className="text-xs text-slate-500">{L("students registered", "የተመዘገቡ ተማሪዎች")}</p>
        </div>
        <div className={`p-4 rounded-xl ${isDark ? "bg-slate-800" : "bg-white"} shadow-sm`}>
          <div className="flex items-center gap-2 mb-2">
            <FiUsers className="w-5 h-5 text-blue-500" />
            <span className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>{L("Cafe staff", "የካፌ ሰራተኞች")}</span>
          </div>
          <p className="text-2xl font-bold text-blue-600">{stats.staffCount}</p>
        </div>
        <div className={`p-4 rounded-xl ${isDark ? "bg-slate-800" : "bg-white"} shadow-sm`}>
          <div className="flex items-center gap-2 mb-2">
            <FiCheckCircle className="w-5 h-5 text-emerald-500" />
            <span className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>{L("Verified today", "ዛሬ የተረጋገጡ")}</span>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{stats.todayVerifications}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="glass-panel rounded-2xl p-4">
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Quick Actions", "ፈጣን ተግባራት")}
          </h3>
          <div className="flex flex-wrap gap-2 text-xs">
            <button onClick={() => navigate("/admin/students")} className="btn-primary">
              {L("Manage Students", "ተማሪዎችን አስተዳድር")}
            </button>
            <button
              onClick={() => navigate("/admin/menu")}
              className="btn-primary bg-emerald-500 hover:bg-emerald-600"
            >
              {L("Send Today’s Menu", "የዛሬን ምናሌ ላክ")}
            </button>
            <button
              onClick={() => navigate("/admin/reports")}
              className="btn-primary bg-slate-800 hover:bg-slate-700"
            >
              {L("Generate Daily Report", "ዕለታዊ ሪፖርት ፍጠር")}
            </button>
            <button
              onClick={() => navigate("/admin/store")}
              className="btn-primary bg-teal-600 hover:bg-teal-700 flex items-center gap-1"
            >
              <FiPackage className="w-4 h-4" />
              {L("Store & Supplies", "መጋዘን")}
            </button>
            <button
              onClick={() => navigate("/admin/fingerprint-stats")}
              className="btn-primary bg-blue-600 hover:bg-blue-700 flex items-center gap-1"
            >
              <MdFingerprint className="w-4 h-4" />
              {L("Biometric Stats", "የባዮሜትሪክ ስታቲስቲክስ")}
            </button>
            <button
              onClick={() => navigate("/admin/import-students")}
              className="btn-primary bg-indigo-600 hover:bg-indigo-700 flex items-center gap-1"
            >
              <MdSchool className="w-4 h-4" />
              {L("Import from Registrar", "ከሬጅስትራር ያስገቡ")}
            </button>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
              {L("System Health", "የስርዓት ጤና")}
            </h3>
            <div
              className={`w-2 h-2 rounded-full ${systemHealth.api === "online" ? "bg-emerald-500 animate-pulse" : "bg-red-500"}`}
            />
          </div>
          <ul className={`text-xs space-y-2 ${isDark ? "text-slate-100" : "text-slate-700"}`}>
            <li className="flex items-center justify-between">
              <span>{L("API Status:", "API ሁኔታ:")}</span>
              <span
                className={
                  systemHealth.api === "online"
                    ? isDark
                      ? "text-emerald-400"
                      : "text-emerald-600"
                    : "text-red-500"
                }
              >
                {systemHealth.api === "online" ? L("Online ✓", "በመስመር ላይ ✓") : L("Offline ✗", "አልስራም ✗")}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span>MongoDB:</span>
              <span
                className={
                  systemHealth.database === "connected"
                    ? isDark
                      ? "text-emerald-400"
                      : "text-emerald-600"
                    : "text-red-500"
                }
              >
                {systemHealth.database === "connected" ? L("Connected ✓", "ተገናኝቷል ✓") : L("Disconnected ✗", "አልተገናኘም ✗")}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span>{L("Sample round-trip:", "የምላሽ ጊዜ (ናሙና):")}</span>
              <span className={isDark ? "text-blue-400" : "text-blue-600"}>{systemHealth.responseTime}</span>
            </li>
          </ul>
        </div>

        <div className="glass-panel rounded-2xl p-4 lg:col-span-2">
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Biometric Systems", "የባዮሜትሪክ ስርዓቶች")}
          </h3>
          <ul className={`text-xs space-y-1 ${isDark ? "text-slate-100" : "text-slate-700"}`}>
            <li>
              • {L("Face Recognition:", "የፊት ተመሳሳይነት:")}{" "}
              <span className={isDark ? "text-emerald-400" : "text-emerald-600"}>{L("Active", "ንቁ")}</span>
            </li>
            <li>
              • {L("Fingerprint (ZK Scanner):", "የጣት አሻራ (ZK ሴንሰር):")}{" "}
              <span className={isDark ? "text-emerald-400" : "text-emerald-600"}>{L("Active", "ንቁ")}</span>
            </li>
            <li>
              • {L("Auto-Identification:", "ራስ-ሰር መለየት:")}{" "}
              <span className={isDark ? "text-emerald-400" : "text-emerald-600"}>{L("Enabled", "በርቷል")}</span>
            </li>
          </ul>
          <button
            onClick={() => navigate("/admin/fingerprint-stats")}
            className="mt-3 w-full py-2 rounded-lg bg-purple-500 hover:bg-purple-600 text-white text-xs font-medium transition flex items-center justify-center gap-2"
          >
            <MdFingerprint className="w-4 h-4" />
            {L("View Biometric Stats", "የባዮሜትሪክ ስታቲስቲክስ ይመልከቱ")}
          </button>
        </div>
      </div>

      <div className={`p-4 rounded-2xl ${isDark ? "bg-slate-800" : "bg-white"} shadow-sm`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className={`font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Latest Meal Verifications", "የቅርብ ጊዜ የምግብ ማረጋገጫዎች")}
          </h3>
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className={`p-2 rounded-lg ${isDark ? "hover:bg-slate-700" : "hover:bg-slate-100"} transition`}
          >
            <FiActivity className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
        <SimpleTable
          columns={[
            { key: "student", label: L("Student", "ተማሪ") },
            { key: "mealType", label: L("Meal", "ምግብ") },
            { key: "date", label: L("Time", "ሰዓት") },
            { key: "method", label: L("Method", "ዘዴ") },
          ]}
          data={recentMeals}
        />
      </div>
    </Layout>
  );
};
