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
  const [mealStatus, setMealStatus] = useState({
    breakfast: false,
    lunch: false,
    dinner: false,
  });
  const [staffNotifications, setStaffNotifications] = useState([]);

  useEffect(() => {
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

    const loadStaffNotifications = async () => {
      try {
        const res = await API.get("/student/notifications");
        const all = Array.isArray(res.data) ? res.data : [];
        const staffOnly = all.filter((n) => n?.source === "staff").slice(0, 5);
        setStaffNotifications(staffOnly);
      } catch {
        setStaffNotifications([]);
      }
    };

    loadMealStatus();
    loadStaffNotifications();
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

      {/* Biometric Registration Options */}
      <div className={`glass-panel rounded-2xl p-4 ${isDark ? "text-white" : "text-slate-700"}`}>
        <h3 className={`text-sm font-semibold mb-3 ${isDark ? "text-white" : "text-slate-900"}`}>
          {L("Biometric Registration", "የባዮሜትሪክ ምዝገባ")}
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => navigate("/student/face-register")}
            className={`p-3 rounded-xl text-xs font-medium transition ${
              isDark
                ? "bg-primary-500/20 text-primary-300 hover:bg-primary-500/30"
                : "bg-primary-100 text-primary-700 hover:bg-primary-200"
            }`}
          >
            <span className="block text-lg mb-1">📷</span>
            {L("Register Face", "ፊት ምዝገባ")}
          </button>
          <button
            onClick={() => navigate("/student/fingerprint-register")}
            className={`p-3 rounded-xl text-xs font-medium transition ${
              isDark
                ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
            }`}
          >
            <span className="block text-lg mb-1">👆</span>
            {L("Register Fingerprint", "አሳቢ ምዝገባ")}
          </button>
        </div>
        <p className={`text-[10px] mt-2 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
          {L("Register your biometric data for quick and secure cafe access.", "ለፈጣን እና ደህና የካፌ መግቢያ የባዮሜትሪክ ዳታዎን ይመዝግቡ።")}
        </p>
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

      {/* Fingerprint Registration Status */}
      <div className={`glass-panel rounded-2xl p-4 ${isDark ? "text-white" : "text-slate-700"}`}>
        <div className="flex items-center justify-between mb-2">
          <h3 className={`text-sm font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>
            {L("Your Biometric Status", "የእርስዎ ባዮሜትሪክ ሁኔታ")}
          </h3>
        </div>
        <ul className="text-xs space-y-2">
          <li className="flex items-center gap-2">
            <span className={isDark ? "text-emerald-400" : "text-emerald-600"}>✓</span>
            <span>{L("Face Recognition: Registered", "የፊት ተመሳሳይነት: ተመዝግቧል")}</span>
          </li>
          <li className="flex items-center gap-2">
            <span className={isDark ? "text-yellow-400" : "text-yellow-600"}>○</span>
            <span>{L("Fingerprint (ZK): Not Registered", "የጣት አሻራ (ZK): አልተመዘገበም")}</span>
            <button
              onClick={() => navigate("/student/fingerprint-register")}
              className={`ml-2 px-2 py-0.5 rounded text-[10px] ${
                isDark
                  ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                  : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
              }`}
            >
              {L("Register Now", "አሁን ይመዝገቡ")}
            </button>
          </li>
        </ul>
      </div>

      <div className={`glass-panel rounded-2xl p-4 text-xs ${isDark ? "text-white" : "text-slate-700"}`}>
        <div className="flex items-center justify-between mb-2">
          <h3 className={`text-sm font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>
            {L("Notifications (Cafe Staff)", "ማሳወቂያዎች (ካፌ ሰራተኞች)")}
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
          {staffNotifications.length > 0 ? (
            staffNotifications.map((notif, idx) => (
              <li
                key={idx}
                className={`flex items-start gap-2 ${
                  notif.type === "warning"
                    ? (isDark ? "text-yellow-200" : "text-yellow-700")
                    : (isDark ? "text-white" : "text-slate-700")
                }`}
              >
                <span className="mt-0.5">•</span>
                <span>{notif.message}</span>
              </li>
            ))
          ) : (
            <li>{L("No new notifications from cafe staff.", "አዲስ ማሳወቂያ ከካፌ ሰራተኞች የለም።")}</li>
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
    </Layout>
  );
};

