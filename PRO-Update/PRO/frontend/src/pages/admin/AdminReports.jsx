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
  const [mealDetails, setMealDetails] = useState([]);
  const [storeUsageSummary, setStoreUsageSummary] = useState([]);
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
      setMealDetails(Array.isArray(res.data.mealDetails) ? res.data.mealDetails : []);
      setStoreUsageSummary(Array.isArray(res.data.storeUsageSummary) ? res.data.storeUsageSummary : []);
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
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const generatedAt = new Date().toLocaleString();
    const margin = 14;

    // ── Header Banner ──
    doc.setFillColor(30, 41, 59);
    doc.rect(0, 0, pageW, 36, "F");
    doc.setFillColor(16, 185, 129);
    doc.rect(0, 36, pageW, 3, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text(L("Bahir Dar University", "ባህር ዳር ዩኒቨርሲቲ"), margin, 15);
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(L("Cafe Management System — Report", "የካፌ አስተዳደር ስርዓት — ሪፖርት"), margin, 24);
    doc.setFontSize(8);
    doc.setTextColor(180, 220, 200);
    doc.text(`${L("Generated", "የተፈጠረበት ጊዜ")}: ${generatedAt}`, margin, 32);

    const periodDays =
      summary?.from && summary?.to
        ? Math.max(
            1,
            Math.round(
              (new Date(summary.to).getTime() - new Date(summary.from).getTime()) / (1000 * 60 * 60 * 24)
            )
          )
        : 0;
    const isAnnualStyle = periodDays >= 270;

    // ── Summary Stat Boxes ──
    let y = 46;
    doc.setTextColor(60, 60, 60);

    if (summary) {
      const boxW = (pageW - margin * 2 - 12) / 4;
      const boxH = 22;
      const stats = [
        { label: L("Total Meals", "ጠቅላላ ምግቦች"), value: String(summary.totalMeals || 0), color: [16, 185, 129] },
        { label: L("No meal (7d)", "ያልተረጋገጠ ምግብ"), value: String(summary.defaultersCount || 0), color: [239, 68, 68] },
        { label: L("Period From", "ከ"), value: new Date(summary.from).toLocaleDateString(), color: [59, 130, 246] },
        { label: L("Period To", "እስከ"), value: new Date(summary.to).toLocaleDateString(), color: [59, 130, 246] },
      ];

      stats.forEach((s, i) => {
        const bx = margin + i * (boxW + 4);
        // Box background
        doc.setFillColor(245, 247, 250);
        doc.roundedRect(bx, y, boxW, boxH, 2, 2, "F");
        // Left accent bar
        doc.setFillColor(...s.color);
        doc.rect(bx, y, 3, boxH, "F");
        // Label
        doc.setFontSize(7);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(120, 120, 120);
        doc.text(s.label, bx + 7, y + 8);
        // Value
        doc.setFontSize(13);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30, 41, 59);
        doc.text(s.value, bx + 7, y + 17);
      });

      y += boxH + 10;
    } else {
      y = 46;
    }

    if (summary) {
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(70, 70, 70);
      const intro = L(
        "This document summarizes verified meal services in the Bahir Dar University cafe management system, including counts by meal type and a register of students who had no verified meal during the monitoring window.",
        "ይህ ሰነድ በባህር ዳር ዩኒቨርሲቲ የካፌ አስተዳደር ስርዓት ውስጥ የተረጋገጡ የምግብ አገልግሎቶችን፣ በምግብ አይነት ብዛት እና በአገልግሎት ጊዜ ውስጥ ያልተረጋገጠ ምግብ ያላቸውን ተማሪዎች ዝርዝር ያጠቃልላል።"
      );
      const introLines = doc.splitTextToSize(intro, pageW - margin * 2);
      doc.text(introLines, margin, y);
      y += introLines.length * 4 + 6;

      if (isAnnualStyle) {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30, 41, 59);
        doc.text(L("Annual report highlights", "የአመታዊ ሪፖርት ዋና ነጥቦች"), margin, y);
        y += 5;
        doc.setFont("helvetica", "normal");
        doc.setTextColor(70, 70, 70);
        const annualText = L(
          "Annual reporting consolidates a full operational cycle: review total meals served, closing stock and shortage incidents, student compliance with face or fingerprint verification, and corrective actions planned with cafe staff and the registrar.",
          "የአመታዊ ሪፖርት ሙሉ የስራ ክፍለ ጊዜን ያጠቃልላል፡ አጠቃላይ የተሰሩ ምግቦች፣ የመጨረሻ ክምችት እና የአቅርቦት እጥረት፣ ተማሪዎች ከፊት ወይም ከጣት አሻራ ማረጋገጫ ጋር ተገቢነት፣ እና ከካፌ ሰራተኞች እና ከምዝገባ ጋር በታቀዱ ድርጊቶች ይገመግማል።"
        );
        const annLines = doc.splitTextToSize(annualText, pageW - margin * 2);
        doc.text(annLines, margin, y);
        y += annLines.length * 4 + 8;
      }
    }

    // ── Meal Report Table ──
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text(L("Meal Attendance Report", "የምግብ መገኘት ሪፖርት"), margin, y);
    y += 2;
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(0.8);
    doc.line(margin, y, margin + 50, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [[L("Date", "ቀን"), L("Meal Type", "የምግብ አይነት"), L("Served", "የተሰጠ")]],
      body: records.length
        ? records.map((row) => [row.date, row.mealType, String(row.count)])
        : [[L("No meal data available", "የምግብ ዳታ የለም"), "-"]],
      theme: "grid",
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 9,
        halign: "center",
      },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      styles: {
        fontSize: 9,
        cellPadding: 4,
        lineColor: [220, 225, 230],
        lineWidth: 0.3,
      },
      columnStyles: {
        2: { halign: "center", fontStyle: "bold" },
      },
      margin: { left: margin, right: margin },
    });

    // ── Defaulter Table ──
    const defaulterY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 12 : y + 40;

    // Check if we need a new page
    if (defaulterY > pageH - 60) {
      doc.addPage();
      y = 20;
    }

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(185, 28, 28);
    doc.text(L("Students — no verified meal (period)", "ተማሪዎች — በጊዜው ውስጥ ያልተረጋገጠ ምግብ"), margin, defaulterY > pageH - 60 ? y : defaulterY);
    const defTitleY = defaulterY > pageH - 60 ? y + 2 : defaulterY + 2;
    doc.setDrawColor(239, 68, 68);
    doc.setLineWidth(0.8);
    doc.line(margin, defTitleY, margin + 45, defTitleY);

    autoTable(doc, {
      startY: defTitleY + 4,
      head: [["#", L("Student Name", "የተማሪ ስም"), L("Email", "ኢሜይል")]],
      body: defaulters.length
        ? defaulters.map((row, i) => [String(i + 1), row.name || "-", row.email || "-"])
        : [[L("No students in this category for the selected period", "ለተመረጠው ጊዜ በዚህ ምድብ ተማሪ የለም"), "", ""]],
      theme: "grid",
      headStyles: {
        fillColor: [185, 28, 28],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 9,
        halign: "center",
      },
      alternateRowStyles: { fillColor: [255, 245, 245] },
      styles: {
        fontSize: 9,
        cellPadding: 4,
        lineColor: [220, 225, 230],
        lineWidth: 0.3,
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 12 },
      },
      margin: { left: margin, right: margin },
    });

    let yDetail = doc.lastAutoTable ? doc.lastAutoTable.finalY + 14 : defTitleY + 40;
    if (yDetail > pageH - 80) {
      doc.addPage();
      yDetail = 20;
    }

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text(L("Meal recipients (detail)", "ምግብ የተቀበሉ (ዝርዝር)"), margin, yDetail);
    yDetail += 6;

    const detailRows = (mealDetails || []).slice(0, 500).map((row, i) => [
      String(i + 1),
      row.studentName || "—",
      row.studentNumber || "—",
      row.email || "—",
      String(row.mealType || "—"),
      row.verifiedAt ? new Date(row.verifiedAt).toLocaleString() : "—",
      String(row.verificationMethod || "—"),
      row.verifiedByName || "—",
      row.department || "—",
    ]);

    autoTable(doc, {
      startY: yDetail,
      head: [
        [
          "#",
          L("Student", "ተማሪ"),
          L("St. ID", "መ.ቁ"),
          L("Email", "ኢሜይል"),
          L("Meal", "ምግብ"),
          L("Time", "ሰዓት"),
          L("Method", "ዘዴ"),
          L("Verified by", "ያረጋገጠ"),
          L("Dept.", "ዲፓ."),
        ],
      ],
      body:
        detailRows.length > 0
          ? detailRows
          : [[L("No meal detail rows", "ዝርዝር የለም"), "", "", "", "", "", "", "", ""]],
      theme: "grid",
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 7 },
      styles: { fontSize: 7, cellPadding: 2 },
      margin: { left: margin, right: margin },
    });

    let yStore = doc.lastAutoTable ? doc.lastAutoTable.finalY + 14 : yDetail + 40;
    if (yStore > pageH - 60) {
      doc.addPage();
      yStore = 20;
    }

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(59, 130, 246);
    doc.text(L("Store / food supply used (period)", "መጋዘን / የምግብ አቅርቦት መጠን (ጊዜ)"), margin, yStore);
    yStore += 6;

    const storeRows = (storeUsageSummary || []).map((s) => [
      s.name || "—",
      String(s.totalQuantityUsed ?? 0),
      s.unit || "—",
    ]);

    autoTable(doc, {
      startY: yStore,
      head: [[L("Supply item", "ዕቃ"), L("Quantity used", "የተጠቀመ"), L("Unit", "ክፍል")]],
      body:
        storeRows.length > 0
          ? storeRows
          : [[L("No store usage logged in this period", "በዚህ ጊዜ መጋዘን መዝገብ የለም"), "", ""]],
      theme: "grid",
      headStyles: { fillColor: [59, 130, 246], textColor: [255, 255, 255], fontSize: 9 },
      styles: { fontSize: 9, cellPadding: 4 },
      margin: { left: margin, right: margin },
    });

    // ── Footer on every page ──
    const totalPages = doc.internal.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      const py = doc.internal.pageSize.getHeight();
      // Footer line
      doc.setDrawColor(200, 205, 210);
      doc.setLineWidth(0.3);
      doc.line(margin, py - 14, pageW - margin, py - 14);
      // Footer text
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(140, 140, 140);
      doc.text(L("Bahir Dar University Cafe Management System", "ባህር ዳር ዩኒቨርሲቲ የካፌ አስተዳደር ስርዓት"), margin, py - 9);
      doc.text(`${L("Page", "ገጽ")} ${p} / ${totalPages}`, pageW - margin - 20, py - 9);
      doc.text(`© ${new Date().getFullYear()}`, pageW - margin - 4, py - 4, { align: "right" });
    }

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
            className="btn-primary bg-indigo-600 hover:bg-indigo-700"
            type="button"
            onClick={() => {
              const y = new Date().getFullYear();
              const from = new Date(y, 0, 1);
              const to = new Date(y, 11, 31, 23, 59, 59, 999);
              loadReports({ from: from.toISOString(), to: to.toISOString() });
            }}
          >
            {L("Annual Report", "አመታዊ ሪፖርት")}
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
              <span className={isDark ? "text-slate-300" : "text-slate-600"}>{L("No verified meal (7d):", "ያልተረጋገጠ ምግብ (7 ቀን):")}</span>{" "}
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
            {L("Students — no verified meal (7-day window)", "ተማሪዎች — ያልተረጋገጠ ምግብ (7 ቀን)")}
          </h3>
          <p className={`text-xs mb-2 ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L("Active students who had no verified meal in the last 7 days.", "በመጨረሻው 7 ቀን ውስጥ ያልተረጋገጠ ምግብ ለያላቸው ንቁ ተማሪዎች።")}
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

      <div className="grid lg:grid-cols-1 gap-4 mt-4">
        <div>
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Meal recipients (names & times)", "ምግብ የተቀበሉ (ስሞች እና ሰዓቶች)")}
          </h3>
          {loading ? (
            <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>{L("Loading...", "በመጫን ላይ...")}</p>
          ) : (
            <SimpleTable
              columns={[
                { key: "studentName", label: L("Student", "ተማሪ") },
                { key: "studentNumber", label: L("ID", "መለያ") },
                { key: "mealType", label: L("Meal", "ምግብ") },
                {
                  key: "verifiedAt",
                  label: L("Time", "ሰዓት"),
                  formatter: (v) => (v ? new Date(v).toLocaleString() : "—"),
                },
                { key: "verificationMethod", label: L("Method", "ዘዴ") },
                { key: "verifiedByName", label: L("Verified by", "ያረጋገጠ") },
                { key: "department", label: L("Department", "ዲፓርትመንት") },
              ]}
              data={mealDetails.slice(0, 150)}
            />
          )}
        </div>
        <div>
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Store usage (same period as report)", "የመጋዘን መጠቀም (ከሪፖርቱ ጋር)")}
          </h3>
          <p className={`text-xs mb-2 ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L("Quantities logged from Store when ingredients are consumed (daily / weekly / monthly / annual follows the buttons above).", "ከመጋዘን የተመዘገበ ብዛት።")}
          </p>
          {loading ? (
            <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>{L("Loading...", "በመጫን ላይ...")}</p>
          ) : (
            <SimpleTable
              columns={[
                { key: "name", label: L("Supply", "አቅርቦት") },
                { key: "totalQuantityUsed", label: L("Used", "የተጠቀመ") },
                { key: "unit", label: L("Unit", "ክፍል") },
              ]}
              data={storeUsageSummary}
            />
          )}
        </div>
      </div>
    </Layout>
  );
};

