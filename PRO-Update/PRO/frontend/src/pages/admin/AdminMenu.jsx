import React, { useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

export const AdminMenu = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [menu, setMenu] = useState({
    date: new Date().toISOString().slice(0, 10),
    breakfast: "ቸቸብሳ + ወተት",
    lunch: "ሩዝ + ዎት",
    dinner: "ፓስታ + ሶስ",
  });

  const handleChange = (e) => {
    setMenu({ ...menu, [e.target.name]: e.target.value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await API.post("/admin/menu", menu);
      alert(L("Success: Daily menu saved.", "ተሳክቷል: ዕለታዊ ምናሌ ተቀምጧል።"));
    } catch (err) {
      alert(getErrorMessage(err, L("Error: Failed to save menu.", "ስህተት: ምናሌን ማስቀመጥ አልተሳካም።")));
    }
  };

  return (
    <Layout title={L("Admin • Daily Menu Management", "አስተዳዳሪ • ዕለታዊ ምናሌ አስተዳደር")}>
      <form onSubmit={handleSave} className="glass-panel rounded-2xl p-4 space-y-3 max-w-xl">
        <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>{L("Publish / Edit Daily Menu", "ዕለታዊ ምናሌ ላክ / አርም")}</h3>
        <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>
          {L("This form sends menu data to", "ይህ ፎርም የምናሌ ዳታን ወደ")}{" "}
          <span className={isDark ? "text-slate-50" : "text-slate-700"}>POST /api/admin/menu</span>.
        </p>
        <div className="space-y-1 text-xs">
          <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Date", "ቀን")}</label>
          <input
            className="input"
            type="date"
            name="date"
            value={menu.date}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-1 text-xs">
          <label className={isDark ? "text-white font-medium" : "text-slate-700"}>{L("Breakfast", "ቁርስ")}</label>
          <textarea
            className="input h-16"
            name="breakfast"
            value={menu.breakfast}
            onChange={handleChange}
            placeholder={L("e.g. Chechebsa + Milk", "ለምሳሌ: ቸቸብሳ + ወተት")}
          />
        </div>
        <div className="space-y-1 text-xs">
          <label className={isDark ? "text-white font-medium" : "text-slate-700"}>{L("Lunch", "ምሳ")}</label>
          <textarea
            className="input h-16"
            name="lunch"
            value={menu.lunch}
            onChange={handleChange}
            placeholder={L("e.g. Rice + Wot", "ለምሳሌ: ሩዝ + ዎት")}
          />
        </div>
        <div className="space-y-1 text-xs">
          <label className={isDark ? "text-white font-medium" : "text-slate-700"}>{L("Dinner", "እራት")}</label>
          <textarea
            className="input h-16"
            name="dinner"
            value={menu.dinner}
            onChange={handleChange}
            placeholder={L("e.g. Pasta + Sauce", "ለምሳሌ: ፓስታ + ሶስ")}
          />
        </div>
        <button type="submit" className="btn-primary w-full text-xs">
          {L("Save Menu", "ምናሌ አስቀምጥ")}
        </button>
      </form>
    </Layout>
  );
};

