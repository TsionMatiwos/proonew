import React, { useEffect, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

export const StaffTodayServed = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [today, setToday] = useState([]);

  const loadToday = async () => {
    try {
      const res = await API.get("/staff/today-served");
      const mapped = res.data.map((r) => ({
        student: r.studentId?.name || L("Unknown", "ያልታወቀ"),
        mealType: r.mealType,
        time: new Date(r.createdAt).toLocaleTimeString(),
      }));
      setToday(mapped);
    } catch (err) {
      alert(getErrorMessage(err, L("Error: Failed to load today's served list.", "ስህተት: የዛሬ የተሰሩ ዝርዝርን ማስጫን አልተሳካም።")));
    }
  };

  useEffect(() => {
    loadToday();
  }, []);

  return (
    <Layout title={L("Cafe Staff • Today Served", "የካፌ ሰራተኛ • ዛሬ የተሰሩ")}>
      <p className={`text-xs mb-2 ${isDark ? "text-slate-200" : "text-slate-600"}`}>
        {L("This page loads served students from", "ይህ ገጽ የተሰሩ ተማሪዎችን ይጭናል ከ")}{" "}
        <span className={isDark ? "text-slate-50" : "text-slate-700"}>GET /api/staff/today-served</span>.
      </p>
      <SimpleTable
        columns={[
          { key: "student", label: L("Student", "ተማሪ") },
          { key: "mealType", label: L("Meal", "ምግብ") },
          { key: "time", label: L("Time", "ሰዓት") },
        ]}
        data={today}
      />
    </Layout>
  );
};

