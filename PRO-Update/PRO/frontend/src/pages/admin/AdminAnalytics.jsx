import React from "react";
import { Layout } from "../../components/Layout.jsx";
import { StatCard } from "../../components/Cards.jsx";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

export const AdminAnalytics = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);

  // Example data until you connect real analytics from the backend.
  const trendData = [
    { day: "Mon", breakfast: 220, lunch: 340, dinner: 180 },
    { day: "Tue", breakfast: 240, lunch: 310, dinner: 200 },
    { day: "Wed", breakfast: 230, lunch: 360, dinner: 210 },
    { day: "Thu", breakfast: 260, lunch: 330, dinner: 190 },
    { day: "Fri", breakfast: 250, lunch: 380, dinner: 220 },
    { day: "Sat", breakfast: 180, lunch: 260, dinner: 150 },
    { day: "Sun", breakfast: 160, lunch: 240, dinner: 130 },
  ];

  return (
    <Layout title={L("Admin • Analytics", "አስተዳዳሪ • ትንተና")}>
      <div className="grid md:grid-cols-3 gap-4 mb-4">
        <StatCard label={L("Average meals / day", "አማካይ ምግብ / ቀን")} value="850" trend={L("Semester average", "የሴሜስተር አማካይ")} />
        <StatCard label={L("Peak serving time", "ከፍተኛ የማቅረብ ሰዓት")} value="12:10" trend={L("Lunch rush peak", "የምሳ ከፍተኛ ጫና")} />
        <StatCard label={L("Active serving halls", "ንቁ የማቅረቢያ አዳራሾች")} value="3" trend={L("Main • Secondary • Tier-2", "ዋና • ሁለተኛ • ደረጃ-2")} />
      </div>

      <div className="glass-panel rounded-2xl p-4 space-y-2">
        <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
          {L("Meal Trend (Demo Chart)", "የምግብ አዝማሚያ (ማሳያ ግራፍ)")}
        </h3>
        <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>
          {L("This graph shows daily meal trends. Later, connect this to your backend analytics API.", "ይህ ግራፍ የዕለታዊ ምግብ አዝማሚያን ያሳያል። በኋላ ከባክኤንድ ትንተና API ጋር ያገናኙት።")}
        </p>
        <ul className={`text-xs list-disc list-inside space-y-1 ${isDark ? "text-slate-100" : "text-slate-700"}`}>
          <li>{L("Daily / weekly meal trends", "የዕለታዊ / ሳምንታዊ የምግብ አዝማሚያ")}</li>
          <li>{L("Breakfast vs Lunch vs Dinner", "ቁርስ ከምሳ እና ከእራት ንፅፅር")}</li>
          <li>{L("Errors/blocked attempts over time (optional)", "ስህተቶች/የታገዱ ሙከራዎች በጊዜ ሂደት (አማራጭ)")}</li>
        </ul>

        <div className={`rounded-xl border mt-2 ${isDark ? "border-slate-700/60 bg-slate-900/20" : "border-slate-200 bg-white/40"} p-3`}>
          <div className="flex items-center justify-between mb-2">
            <p className={`text-xs font-semibold ${isDark ? "text-slate-200" : "text-slate-600"}`}>{L("Daily Meals", "ዕለታዊ ምግቦች")}</p>
            <p className={`text-[10px] ${isDark ? "text-slate-300" : "text-slate-500"}`}>{L("Demo data", "የማሳያ ውሂብ")}</p>
          </div>
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#334155" : "#e2e8f0"} />
                <XAxis dataKey="day" tick={{ fill: isDark ? "#cbd5e1" : "#475569" }} />
                <YAxis tick={{ fill: isDark ? "#cbd5e1" : "#475569" }} />
                <Tooltip
                  contentStyle={{
                    background: isDark ? "rgba(15,23,42,0.95)" : "rgba(255,255,255,0.95)",
                    border: `1px solid ${isDark ? "#334155" : "#e2e8f0"}`,
                  }}
                />
                <Line type="monotone" dataKey="breakfast" stroke="#3b82f6" strokeWidth={3} dot={false} />
                <Line type="monotone" dataKey="lunch" stroke="#8b5cf6" strokeWidth={3} dot={false} />
                <Line type="monotone" dataKey="dinner" stroke="#10b981" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Layout>
  );
};

