import React, { useEffect, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { StatCard } from "../../components/Cards.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";

export const StudentMealStatus = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [status, setStatus] = useState({
    breakfast: false,
    lunch: false,
    dinner: false,
    today: new Date().toLocaleDateString(),
  });
  const [loading, setLoading] = useState(true);

  const loadMealStatus = async () => {
    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];
      const res = await API.get(`/student/meal-status?date=${today}`);
      
      if (res.data) {
        setStatus({
          breakfast: res.data.breakfast || false,
          lunch: res.data.lunch || false,
          dinner: res.data.dinner || false,
          today: res.data.date || today,
        });
      }
    } catch (err) {
      console.error(err);
      // Fallback to default if API fails
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMealStatus();
    // Refresh every 30 seconds
    const interval = setInterval(loadMealStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const getMealStatusText = (mealType) => {
    const statusMap = {
      breakfast: status.breakfast,
      lunch: status.lunch,
      dinner: status.dinner,
    };
    return statusMap[mealType] ? L("Received", "ተቀብለዋል") : L("Not received", "አልተቀበለም");
  };

  const getMealStatusColor = (mealType) => {
    const statusMap = {
      breakfast: status.breakfast,
      lunch: status.lunch,
      dinner: status.dinner,
    };
    return statusMap[mealType] 
      ? (isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-700")
      : (isDark ? "bg-slate-700/50 text-slate-400" : "bg-slate-100 text-slate-600");
  };

  return (
    <Layout title={L("Student • Meal Status", "ተማሪ • የምግብ ሁኔታ")}>
      <div className="space-y-4">
        <div className="glass-panel rounded-2xl p-4">
          <h3 className={`text-sm font-semibold mb-3 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Meal status for", "ለ")} {status.today}
          </h3>
          
          {loading ? (
            <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>{L("Loading...", "በመጫን ላይ...")}</p>
          ) : (
            <div className="grid md:grid-cols-3 gap-3">
              <div className={`rounded-lg p-3 border ${isDark ? "border-slate-700/50" : "border-slate-200"}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs font-semibold ${isDark ? "text-slate-200" : "text-slate-700"}`}>{L("Breakfast", "ቁርስ")}</span>
                  <span className={`text-[10px] px-2 py-1 rounded-full ${getMealStatusColor('breakfast')}`}>
                    {getMealStatusText('breakfast')}
                  </span>
                </div>
                <p className={`text-[11px] ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                  {status.breakfast 
                    ? L("Breakfast received successfully", "ቁርስ በተሳካ ሁኔታ ተቀብለዋል")
                    : L("Breakfast not received yet", "ቁርስ እስካሁን አልተቀበለም")}
                </p>
              </div>

              <div className={`rounded-lg p-3 border ${isDark ? "border-slate-700/50" : "border-slate-200"}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs font-semibold ${isDark ? "text-slate-200" : "text-slate-700"}`}>{L("Lunch", "ምሳ")}</span>
                  <span className={`text-[10px] px-2 py-1 rounded-full ${getMealStatusColor('lunch')}`}>
                    {getMealStatusText('lunch')}
                  </span>
                </div>
                <p className={`text-[11px] ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                  {status.lunch 
                    ? L("Lunch received successfully", "ምሳ በተሳካ ሁኔታ ተቀብለዋል")
                    : L("Lunch not received yet", "ምሳ እስካሁን አልተቀበለም")}
                </p>
              </div>

              <div className={`rounded-lg p-3 border ${isDark ? "border-slate-700/50" : "border-slate-200"}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs font-semibold ${isDark ? "text-slate-200" : "text-slate-700"}`}>{L("Dinner", "እራት")}</span>
                  <span className={`text-[10px] px-2 py-1 rounded-full ${getMealStatusColor('dinner')}`}>
                    {getMealStatusText('dinner')}
                  </span>
                </div>
                <p className={`text-[11px] ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                  {status.dinner 
                    ? L("Dinner received successfully", "እራት በተሳካ ሁኔታ ተቀብለዋል")
                    : L("Dinner not received yet", "እራት እስካሁን አልተቀበለም")}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Notes", "ማስታወሻ")}
          </h3>
          <ul className={`text-xs space-y-1 ${isDark ? "text-slate-200" : "text-slate-700"}`}>
            <li>• {L("One meal can be served once per meal period.", "አንድ ምግብ በአንድ ሰዓት ብቻ ሊቀበል ይችላል")}</li>
            <li>• {L("Meal status refreshes every 30 seconds.", "የምግብ ሁኔታ በየ 30 ሰከንድ ይዘምናል")}</li>
            <li>• {L("If not received, visit cafe staff for face verification.", "ምግብ ካልተቀበሉ ወደ ካፌ ሄደው በፊት ማረጋገጥ ያድርጉ")}</li>
          </ul>
        </div>
      </div>
    </Layout>
  );
};
