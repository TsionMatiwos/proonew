import React, { useEffect, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const StudentHistory = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [history, setHistory] = useState([]);

  const loadHistory = async () => {
    try {
      const res = await API.get("/student/meal-history");
      const mapped = res.data.data.map((r) => ({
        date: new Date(r.createdAt).toLocaleDateString(),
        mealType: r.mealType,
        status: L("Received", "ተቀብሏል"),
      }));
      setHistory(mapped);
    } catch (err) {
      alert(getErrorMessage(err, L("Error: Failed to load meal history.", "ስህተት: የምግብ ታሪክን ማስጫን አልተሳካም።")));
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const exportHistoryPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(L("Student Meal History", "የተማሪ የምግብ ታሪክ"), 14, 16);
    doc.setFontSize(10);
    doc.text(`${L("Generated", "የተፈጠረበት ጊዜ")}: ${new Date().toLocaleString()}`, 14, 23);

    autoTable(doc, {
      startY: 30,
      head: [[L("Date", "ቀን"), L("Meal", "ምግብ"), L("Status", "ሁኔታ")]],
      body: history.length
        ? history.map((row) => [row.date, row.mealType, row.status])
        : [[L("No history found", "ታሪክ አልተገኘም"), "-", "-"]],
      theme: "striped",
      headStyles: { fillColor: [30, 41, 59] },
      styles: { fontSize: 9 },
    });

    doc.save(`meal-history-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <Layout title={L("Student • Meal History", "ተማሪ • የምግብ ታሪክ")}>
      <p className={`text-xs mb-2 ${isDark ? "text-slate-200" : "text-slate-600"}`}>
        {L("This page shows your meal history from", "ይህ ገጽ የምግብ ታሪክ ይያዛል ከ")}{" "}
        <span className={isDark ? "text-slate-50" : "text-slate-700"}>GET /api/student/meal-history</span>.
      </p>
      <button
        type="button"
        onClick={exportHistoryPdf}
        className="btn-primary bg-emerald-500 hover:bg-emerald-600 text-xs mb-3"
      >
        {L("Export PDF", "ወደ PDF ላክ")}
      </button>
      <SimpleTable
        columns={[
          { key: "date", label: L("Date", "ቀን") },
          { key: "mealType", label: L("Meal", "ምግብ") },
          { key: "status", label: L("Status", "ሁኔታ") },
        ]}
        data={history}
      />
    </Layout>
  );
};

