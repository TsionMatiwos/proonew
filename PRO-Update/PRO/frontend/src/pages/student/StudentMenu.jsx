import React, { useEffect, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";

export const StudentMenu = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [menu, setMenu] = useState({
    date: new Date().toDateString(),
    breakfast: "",
    lunch: "",
    dinner: "",
  });

  const loadMenu = async () => {
    try {
      const res = await API.get("/student/menu-today");
      if (res.data) {
        setMenu({
          date: res.data.date || new Date().toDateString(),
          breakfast: res.data.breakfast || "",
          lunch: res.data.lunch || "",
          dinner: res.data.dinner || "",
        });
      }
    } catch (err) {
      // fallback: keep default
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  return (
    <Layout title={L("Student • Today's Menu", "ተማሪ • የዛሬ ምናሌ")}>
      <div className="glass-panel rounded-2xl p-4 space-y-2 max-w-lg">
        <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
          {L("Menu for", "ለ")} {menu.date}
        </h3>
        <ul className={`text-xs space-y-1 ${isDark ? "text-slate-100" : "text-slate-700"}`}>
          <li><span className={isDark ? "text-slate-50 font-semibold" : "text-slate-600"}>{L("Breakfast:", "ቁርስ:")}</span> {menu.breakfast || L("Not set yet", "እስካሁን አልተመዘገበም")}</li>
          <li><span className={isDark ? "text-slate-50 font-semibold" : "text-slate-600"}>{L("Lunch:", "ምሳ:")}</span> {menu.lunch || L("Not set yet", "እስካሁን አልተመዘገበም")}</li>
          <li><span className={isDark ? "text-slate-50 font-semibold" : "text-slate-600"}>{L("Dinner:", "እራት:")}</span> {menu.dinner || L("Not set yet", "እስካሁን አልተመዘገበም")}</li>
        </ul>
        <p className={`text-[11px] mt-2 ${isDark ? "text-slate-200" : "text-slate-600"}`}>
          {L("This page loads daily menu data from", "ይህ ገጽ የዕለታዊ ምናሌ ዳታን ይጭናል ከ")}{" "}
          <span className={isDark ? "text-slate-50" : "text-slate-700"}>GET /api/student/menu-today</span>.
        </p>
      </div>
    </Layout>
  );
};

