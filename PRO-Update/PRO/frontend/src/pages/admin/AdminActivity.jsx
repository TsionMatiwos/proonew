import React, { useEffect, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

export const AdminActivity = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadActivity();
    const interval = setInterval(loadActivity, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadActivity = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/activity", { params: { limit: 100 } });
      setActivities(res.data);
    } catch (err) {
      alert(getErrorMessage(err, L("Error: Failed to load system activity.", "ስህተት: የስርዓት እንቅስቃሴን ማስጫን አልተሳካም።")));
    } finally {
      setLoading(false);
    }
  };

  const getActivityTypeLabel = (type) => {
    const labels = {
      meal_recorded: L("Meal Recorded", "ምግብ ተመዝግቧል"),
      user_created: L("User Created", "ተጠቃሚ ተመዝግቧል"),
      menu_published: L("Menu Published", "የዕለታዊ ምናሌ ታትሟል"),
      face_registered: L("Face Registered", "ፊት ተመዝግቧል"),
      special_case_registered: L("Special-case Registered", "ልዩ ጉዳይ ተመዝግቧል"),
    };
    return labels[type] || type;
  };

  const getActivityTypeColor = (type) => {
    return type === "meal_recorded"
      ? (isDark ? "text-emerald-300" : "text-emerald-700")
      : type === "menu_published"
        ? (isDark ? "text-indigo-300" : "text-indigo-700")
        : type === "face_registered"
          ? (isDark ? "text-fuchsia-300" : "text-fuchsia-700")
          : type === "special_case_registered"
            ? (isDark ? "text-amber-300" : "text-amber-700")
            : (isDark ? "text-blue-300" : "text-blue-700");
  };

  const getUserTypeLabel = (userType) => {
    const map = {
      "cafe": L("Cafe", "ካፌ"),
      "non-cafe": L("Non-Cafe", "ያልሆነ ካፌ"),
      "special-cafe": L("Special Cafe", "ልዩ ካፌ"),
      "Admin": L("Admin", "አስተዳዳሪ"),
      "CafeStaff": L("Cafe Staff", "የካፌ ሰራተኛ"),
      "Student": L("Student", "ተማሪ"),
    };
    return map[userType] || userType || L("Unknown", "ያልታወቀ");
  };

  const getUserTypeBadgeClass = (userType) => {
    if (userType === "special-cafe") return isDark ? "bg-purple-500/20 text-purple-300" : "bg-purple-100 text-purple-700";
    if (userType === "cafe") return isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-700";
    if (userType === "non-cafe") return isDark ? "bg-amber-500/20 text-amber-300" : "bg-amber-100 text-amber-700";
    return isDark ? "bg-slate-700/50 text-slate-200" : "bg-slate-100 text-slate-700";
  };

  return (
    <Layout title={L("Admin • System Activity", "አስተዳዳሪ • የስርዓት እንቅስቃሴ")}>
      <div className="space-y-4">
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
              {L("System Activity Log", "የስርዓት እንቅስቃሴ ምዝግብ")}
            </h3>
            <button
              onClick={loadActivity}
              className="btn-primary text-xs"
            >
              {L("Refresh", "ዳግም አሻሽል")}
            </button>
          </div>
          <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L("This page tracks meal records, user creation, and other important system events.", "ይህ ገጽ የስርዓቱን እንቅስቃሴዎች ያሳያል።")}
          </p>
        </div>

        {loading ? (
          <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>{L("Loading...", "በመጫን ላይ...")}</p>
        ) : (
          <SimpleTable
            columns={[
              {
                key: "type",
                label: L("Type", "ዓይነት"),
                formatter: (val) => (
                  <span className={`text-xs font-semibold ${getActivityTypeColor(val)}`}>
                    {getActivityTypeLabel(val)}
                  </span>
                )
              },
                {
                  key: "userType",
                  label: L("User Type", "የተጠቃሚ አይነት"),
                  formatter: (val) => (
                    <span className={`px-2 py-1 rounded-full text-[10px] font-semibold ${getUserTypeBadgeClass(val)}`}>
                      {getUserTypeLabel(val)}
                    </span>
                  ),
                },
              { key: "description", label: L("Description", "መግለጫ") },
              { key: "user", label: L("User", "ተጠቃሚ") },
              {
                key: "timestamp",
                label: L("Date & Time", "ቀን እና ሰዓት"),
                formatter: (val) => new Date(val).toLocaleString(),
              },
            ]}
            data={activities}
          />
        )}
      </div>
    </Layout>
  );
};
