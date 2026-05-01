import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../../components/Layout.jsx";
import { StatCard } from "../../components/Cards.jsx";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { API } from "../../services/api.js";
import { useLanguage } from "../../context/LanguageContext.jsx";

export const StudentDashboard = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [mealStatus, setMealStatus] = useState({
    breakfast: false,
    lunch: false,
    dinner: false,
  });

  useEffect(() => {
    // Load notifications
    const loadNotifications = async () => {
      try {
        const res = await API.get("/student/notifications");
        if (res.data) {
          setNotifications(res.data.slice(0, 5)); // Show latest 5
        }
      } catch (err) {
        // Fallback notifications
        setNotifications([
          { message: L("Your cafe access is active for this semester.", "በዚህ ሴሜስተር ወደ ካፌ መግባትዎ ንቁ ነው።"), type: "info", date: new Date() },
          { message: L("Peak lunch time is 12:00–12:45. Come slightly earlier to reduce queue time.", "የምሳ ብዙ ተማሪዎች የሚመጡበት ሰዓት 12:00–12:45 ነው፤ ተራን ለመቀነስ በቀድሞ መመጣት ይመከራል።"), type: "info", date: new Date() },
        ]);
      }
    };

    // Load meal status
    const loadMealStatus = async () => {
      try {
        const today = new Date().toISOString().split('T')[0];
        const res = await API.get(`/student/meal-status?date=${today}`);
        if (res.data) {
          setMealStatus({
            breakfast: res.data.breakfast || false,
            lunch: res.data.lunch || false,
            dinner: res.data.dinner || false,
          });
        }
      } catch (err) {
        // Use default
      }
    };

    loadNotifications();
    loadMealStatus();
  }, []);

  const getTodayStatus = () => {
    const meals = [];
    if (mealStatus.breakfast) meals.push(L("Breakfast", "ቁርስ"));
    if (mealStatus.lunch) meals.push(L("Lunch", "ምሳ"));
    if (mealStatus.dinner) meals.push(L("Dinner", "እራት"));
    return meals.length > 0 ? `${meals.join(", ")} ${L("received", "ተቀብለዋል")}` : L("None received", "ምንም አልተቀበለም");
  };

  return (
    <Layout title={L("Student Dashboard", "የተማሪ እይታ")}>
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard 
          label={L("Today Status", "ዛሬ ሁኔታ")} 
          value={getTodayStatus()} 
          trend={mealStatus.lunch ? L("Lunch received", "ምሳ ተቀብለዋል") : L("Lunch pending", "ምሳ ቀርቷል")} 
        />
        <StatCard label={L("Meals This Week", "በዚህ ሳምንት የተቀበሉ ምግቦች")} value="12" trend={L("Full attendance", "ሙሉ መገኘት")} />
        <StatCard label={L("Account Status", "የመለያ ሁኔታ")} value={L("Active", "ንቁ")} trend={L("Cafe access enabled", "ወደ ካፌ መግባት ተከፍቷል")} />
      </div>

      <div className="glass-panel rounded-2xl p-4 space-y-2">
        <h3 className={`text-sm font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>
          {L("Daily Menu", "ዕለታዊ ምናሌ")}
        </h3>
        <ul className={`text-xs space-y-1 ${isDark ? "text-white" : "text-slate-700"}`}>
          <li>{L("Breakfast: Chechebsa + Milk", "ቁርስ: ቸቸብሳ + ወተት")}</li>
          <li>{L("Lunch: Rice + Wot", "ምሳ: ሩዝ + ዎት")}</li>
          <li>{L("Dinner: Pasta + Sauce", "እራት: ፓስታ + ሶስ")}</li>
        </ul>
        <p className={`text-[11px] mt-2 ${isDark ? "text-white" : "text-slate-600"}`}>
          {L("When backend data is available, this card loads from", "ሙሉ እንቅስቃሴ ሲሠራ ይህ ካርድ ዳታን ከ")}
          <span className={isDark ? "text-white font-semibold" : "text-slate-700"}> GET /api/student/menu-today </span>
          {L("endpoint.", "መጠቀም ይጀምራል።")}
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className={`glass-panel rounded-2xl p-4 text-xs ${isDark ? "text-white" : "text-slate-700"}`}>
          <div className="flex items-center justify-between mb-2">
            <h3 className={`text-sm font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>
              {L("Notifications", "ማሳወቂያዎች")}
            </h3>
            <button
              onClick={() => navigate("/student/meal-status")}
              className={`text-[10px] px-2 py-1 rounded transition ${
                isDark 
                  ? "bg-primary-500/20 text-primary-300 hover:bg-primary-500/30" 
                  : "bg-primary-100 text-primary-700 hover:bg-primary-200"
              }`}
            >
              {L("View Meal Status", "የምግብ ሁኔታ ማየት")}
            </button>
          </div>
          <ul className="space-y-2">
            {notifications.length > 0 ? (
              notifications.map((notif, idx) => (
                <li key={idx} className={`flex items-start gap-2 ${
                  notif.type === "warning" 
                    ? (isDark ? "text-yellow-200" : "text-yellow-700")
                    : (isDark ? "text-white" : "text-slate-700")
                }`}>
                  <span className="mt-0.5">•</span>
                  <span>{notif.message}</span>
                </li>
              ))
            ) : (
              <>
                <li>• {L("Your cafe access is active for this semester.", "በዚህ ሴሜስተር ወደ ካፌ መግባትዎ ንቁ ነው።")}</li>
                <li>• {L("Peak lunch time is 12:00–12:45. Come earlier to avoid queue.", "የምሳ ብዙ ተማሪዎች የሚመጡበት ሰዓት 12:00–12:45 ነው፤ ተራን ለመቀነስ በቀድሞ መመጣት ይመከራል።")}</li>
              </>
            )}
          </ul>
        </div>

        <div className={`glass-panel rounded-2xl p-4 text-xs ${isDark ? "text-white" : "text-slate-700"}`}>
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-white" : "text-slate-900"}`}>
            {L("Today's Meal Status", "ዛሬ የምግብ ሁኔታ")}
          </h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={isDark ? "text-white" : "text-slate-700"}>{L("Breakfast:", "ቁርስ:")}</span>
              <span className={`px-2 py-1 rounded-full text-[10px] ${
                mealStatus.breakfast 
                  ? (isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-700")
                  : (isDark ? "bg-slate-700/50 text-slate-400" : "bg-slate-100 text-slate-600")
              }`}>
                {mealStatus.breakfast ? L("Received", "ተቀብለዋል") : L("Not received", "አልተቀበለም")}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className={isDark ? "text-white" : "text-slate-700"}>{L("Lunch:", "ምሳ:")}</span>
              <span className={`px-2 py-1 rounded-full text-[10px] ${
                mealStatus.lunch 
                  ? (isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-700")
                  : (isDark ? "bg-slate-700/50 text-slate-400" : "bg-slate-100 text-slate-600")
              }`}>
                {mealStatus.lunch ? L("Received", "ተቀብለዋል") : L("Not received", "አልተቀበለም")}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className={isDark ? "text-white" : "text-slate-700"}>{L("Dinner:", "እራት:")}</span>
              <span className={`px-2 py-1 rounded-full text-[10px] ${
                mealStatus.dinner 
                  ? (isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-700")
                  : (isDark ? "bg-slate-700/50 text-slate-400" : "bg-slate-100 text-slate-600")
              }`}>
                {mealStatus.dinner ? L("Received", "ተቀብለዋል") : L("Not received", "አልተቀበለም")}
              </span>
            </div>
          </div>
          <button
            onClick={() => navigate("/student/meal-status")}
            className="btn-primary w-full mt-3 text-xs"
          >
            {L("View Full Details", "ሙሉ ዝርዝር ማየት")}
          </button>
        </div>
      </div>
    </Layout>
  );
};

