import React from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../../components/Layout.jsx";
import { StatCard } from "../../components/Cards.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";

export const StaffDashboard = () => {
  const navigate = useNavigate();
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const today = [
    { student: L("Sample Student", "ምሳሌ ተማሪ"), mealType: L("Lunch", "ምሳ"), time: "12:05" },
    { student: L("Sample Student", "ምሳሌ ተማሪ"), mealType: L("Breakfast", "ቁርስ"), time: "07:32" },
  ];

  return (
    <Layout title={L("Cafe Staff Dashboard", "የካፌ ሰራተኛ እይታ")}>
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard label={L("Served Today", "ዛሬ የተሰራ")} value="180" trend={L("Live counter", "የቀጥታ ቆጣሪ")} />
        <StatCard label={L("In Queue", "በተራ")} value="24" trend={L("Estimated queue size", "የተራ መጠን ግምት")} />
        <StatCard label={L("Mismatches", "የተቀየረ (ማመሳሰል)")} value="3" trend={L("Face mismatch cases", "በፊት ስምምነት አለመሆን")} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="glass-panel rounded-2xl p-4 space-y-3">
          <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Quick Actions", "ፈጣን ተግባራት")}
          </h3>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              onClick={() => navigate("/staff/verify")}
              className="btn-primary"
            >
              {L("Face Verify", "በፊት ማረጋገጥ")}
            </button>
            <button
              onClick={() => navigate("/staff/register-special")}
              className="btn-primary bg-emerald-500 hover:bg-emerald-600"
            >
              {L("Register Special Case", "ልዩ ጉዳይ መመዝገብ")}
            </button>
            <button
              onClick={() => navigate("/staff/today")}
              className="btn-primary bg-slate-800 hover:bg-slate-700"
            >
              {L("View Today Served", "ዛሬ የተሰሩትን ማየት")}
            </button>
          </div>
        </div>

        <div>
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-white" : "text-slate-900"}`}>
            {L("Today Served", "ዛሬ የተሰራ")}
          </h3>
          <SimpleTable
            columns={[
              { key: "student", label: L("Student", "ተማሪ") },
              { key: "mealType", label: L("Meal", "ምግብ") },
              { key: "time", label: L("Time", "ሰዓት") },
            ]}
            data={today}
          />
        </div>
      </div>
    </Layout>
  );
};

