import React from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../../components/Layout.jsx";
import { StatCard } from "../../components/Cards.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";

export const AdminDashboard = () => {
  const navigate = useNavigate();
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  // Static placeholders – you can later connect to /admin/reports, etc.
  const lastMeals = [
    { student: L("Sample Student", "ምሳሌ ተማሪ"), mealType: L("Lunch", "ምሳ"), date: L("Today", "ዛሬ") },
    { student: L("Sample Student", "ምሳሌ ተማሪ"), mealType: L("Breakfast", "ቁርስ"), date: L("Today", "ዛሬ") },
  ];

  return (
    <Layout title={L("Admin Dashboard", "የአስተዳዳሪ እይታ")}>
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard label={L("Total meals today", "ዛሬ ጠቅላላ ምግቦች")} value="320" trend={L("vs yesterday +12%", "ከትናንት +12%")} />
        <StatCard label={L("Active cafe students", "ንቁ የካፌ ተማሪዎች")} value="2,450" trend={L("92% registered", "92% ተመዝግበዋል")} />
        <StatCard label={L("Blocked login/verification attempts", "የታገዱ የመግቢያ/ማረጋገጫ ሙከራዎች")} value="7" trend={L("since last reset", "ከመጨረሻ ዳግም ማስጀመር በኋላ")} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="glass-panel rounded-2xl p-4">
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Quick Actions", "ፈጣን ተግባራት")}
          </h3>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              onClick={() => navigate("/admin/students")}
              className="btn-primary"
            >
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
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("System Health", "የስርዓት ጤና")}
          </h3>
          <ul className={`text-xs space-y-1 ${isDark ? "text-slate-100" : "text-slate-700"}`}>
            <li>• {L("API Status:", "API ሁኔታ:")} <span className={isDark ? "text-emerald-400" : "text-emerald-600"}>{L("Online", "በመስመር ላይ")}</span></li>
            <li>• MongoDB: <span className={isDark ? "text-emerald-400" : "text-emerald-600"}>{L("Connected", "ተገናኝቷል")}</span></li>
            <li>• {L("Avg response time:", "አማካይ ምላሽ ጊዜ:")} &lt; 300ms</li>
          </ul>
        </div>
      </div>

      <div>
        <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
          {L("Latest meal registrations (Sample)", "የቅርብ ጊዜ የምግብ ምዝገባዎች (ምሳሌ)")}
        </h3>
        <SimpleTable
          columns={[
            { key: "student", label: L("Student", "ተማሪ") },
            { key: "mealType", label: L("Meal", "ምግብ") },
            { key: "date", label: L("Date", "ቀን") },
          ]}
          data={lastMeals}
        />
      </div>
    </Layout>
  );
};

