import React, { useEffect, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const AdminReports = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [records, setRecords] = useState([]);
  const [defaulters, setDefaulters] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadReports = async (range) => {
    try {
      setLoading(true);
      const res = await API.get("/admin/reports", { params: range });
      const aggregated = Object.entries(res.data.summary.byMealType || {}).map(
        ([mealType, count]) => ({
          date: new Date(res.data.summary.from).toDateString(),
          mealType,
          count,
        })
      );
      setRecords(aggregated);
      setDefaulters(res.data.defaulters || []);
      setSummary(res.data.summary);
    } catch (err) {
      alert(getErrorMessage(err, L("Error: Failed to load reports.", "ስህተት: ሪፖርቶችን ማስጫን አልተሳካም።")));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports({});
  }, []);

  const exportReportsPdf = () => {
    const doc = new jsPDF();
    const generatedAt = new Date().toLocaleString();

    doc.setFontSize(16);
    doc.text(L("University Cafe Report", "የዩኒቨርሲቲ ካፌ ሪፖርት"), 14, 16);
    doc.setFontSize(10);
    doc.text(`${L("Generated", "የተፈጠረበት ጊዜ")}: ${generatedAt}`, 14, 23);

    if (summary) {
      doc.text(`${L("Total Meals", "ጠቅላላ ምግቦች")}: ${summary.totalMeals || 0}`, 14, 30);
      doc.text(`${L("Defaulters", "ያልተመገቡ")}: ${summary.defaultersCount || 0}`, 14, 36);
      doc.text(`${L("From", "ከ")}: ${new Date(summary.from).toLocaleDateString()}`, 14, 42);
      doc.text(`${L("To", "እስከ")}: ${new Date(summary.to).toLocaleDateString()}`, 14, 48);
    }

    autoTable(doc, {
      startY: 55,
      head: [[L("Date", "ቀን"), L("Meal Type", "የምግብ አይነት"), L("Served", "የተሰጠ")]],
      body: records.map((row) => [row.date, row.mealType, String(row.count)]),
      theme: "striped",
      headStyles: { fillColor: [30, 41, 59] },
      styles: { fontSize: 9 },
    });

    autoTable(doc, {
      startY: doc.lastAutoTable ? doc.lastAutoTable.finalY + 8 : 70,
      head: [[L("Defaulter Name", "ያልተመገበ ስም"), L("Email", "ኢሜይል")]],
      body: defaulters.length
        ? defaulters.map((row) => [row.name || "-", row.email || "-"])
        : [[L("No defaulters in selected period", "በተመረጠው ጊዜ ያልተመገቡ የሉም"), "-"]],
      theme: "striped",
      headStyles: { fillColor: [185, 28, 28] },
      styles: { fontSize: 9 },
    });

    doc.save(`admin-report-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <Layout title={L("Admin • Reports", "አስተዳዳሪ • ሪፖርቶች")}>
      <div className="glass-panel rounded-2xl p-4 mb-4">
        <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
          {L("Generate Summary", "ማጠቃለያ ፍጠር")}
        </h3>
        <p className={`text-xs mb-2 ${isDark ? "text-slate-200" : "text-slate-600"}`}>
          {L("This page reads report analytics from", "ይህ ገጽ የሪፖርት ትንተናን ይወስዳል ከ")}{" "}
          <span className={isDark ? "text-slate-50" : "text-slate-700"}>GET /api/admin/reports</span>.
        </p>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            className="btn-primary"
            type="button"
            onClick={() => loadReports({})}
          >
            {L("Daily Report", "ዕለታዊ ሪፖርት")}
          </button>
          <button
            className="btn-primary bg-slate-800 hover:bg-slate-700"
            type="button"
            onClick={() => {
              const now = new Date();
              const from = new Date(now);
              from.setDate(from.getDate() - 7);
              loadReports({ from: from.toISOString(), to: now.toISOString() });
            }}
          >
            {L("Weekly Report", "ሳምንታዊ ሪፖርት")}
          </button>
          <button
            className="btn-primary bg-slate-800 hover:bg-slate-700"
            type="button"
            onClick={() => {
              const now = new Date();
              const from = new Date(now);
              from.setMonth(from.getMonth() - 1);
              loadReports({ from: from.toISOString(), to: now.toISOString() });
            }}
          >
            {L("Monthly Report", "ወራዊ ሪፖርት")}
          </button>
          <button
            className="btn-primary bg-emerald-500 hover:bg-emerald-600"
            type="button"
            onClick={exportReportsPdf}
          >
            {L("Export PDF", "ወደ PDF ላክ")}
          </button>
        </div>
      </div>

      {summary && (
        <div className="glass-panel rounded-2xl p-4 mb-4">
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Summary", "ማጠቃለያ")}
          </h3>
          <div className="grid md:grid-cols-3 gap-3 text-xs">
            <div>
              <span className={isDark ? "text-slate-300" : "text-slate-600"}>{L("Total meals:", "አጠቃላይ ምግቦች:")}</span>{" "}
              <span className={`font-bold ${isDark ? "text-slate-50" : "text-slate-900"}`}>{summary.totalMeals}</span>
            </div>
            <div>
              <span className={isDark ? "text-slate-300" : "text-slate-600"}>{L("Defaulters:", "የተከላካይ ተማሪዎች:")}</span>{" "}
              <span className={`font-bold ${isDark ? "text-red-300" : "text-red-700"}`}>{summary.defaultersCount || 0}</span>
            </div>
            <div>
              <span className={isDark ? "text-slate-300" : "text-slate-600"}>{L("From:", "ከ:")}</span>{" "}
              <span className={isDark ? "text-slate-200" : "text-slate-700"}>
                {new Date(summary.from).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <div>
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Meal Report", "የምግብ ሪፖርት")}
          </h3>
          {loading ? (
            <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>{L("Loading...", "በመጫን ላይ...")}</p>
          ) : (
            <SimpleTable
              columns={[
                { key: "date", label: L("Date", "ቀን") },
                { key: "mealType", label: L("Meal Type", "የምግብ አይነት") },
                { key: "count", label: L("Served", "የተሰራ") },
              ]}
              data={records}
            />
          )}
        </div>
        <div>
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Defaulter Students (Last 7 Days)", "የተከላካይ ተማሪዎች (የመጨረሻ 7 ቀናት)")}
          </h3>
          <p className={`text-xs mb-2 ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L("Students who did not receive meals in the last 7 days.", "በመጨረሻ 7 ቀናት ውስጥ ምግብ ያልተቀበሉ ተማሪዎች")}
          </p>
          {loading ? (
            <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>{L("Loading...", "በመጫን ላይ...")}</p>
          ) : (
            <SimpleTable
              columns={[
                { key: "name", label: L("Name", "ስም") },
                { key: "email", label: L("Email", "ኢሜይል") },
              ]}
              data={defaulters}
            />
          )}
        </div>
      </div>
    </Layout>
  );
};

