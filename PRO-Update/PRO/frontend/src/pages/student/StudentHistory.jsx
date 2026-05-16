import React, { useEffect, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { useAuth } from "../../context/AuthContext.jsx";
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

  const { user } = useAuth();

  const exportHistoryPdf = () => {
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
    doc.text(L("Student Meal History", "የተማሪ የምግብ ታሪክ"), margin, 24);
    doc.setFontSize(8);
    doc.setTextColor(180, 220, 200);
    doc.text(`${L("Generated", "የተፈጠረበት ጊዜ")}: ${generatedAt}`, margin, 32);

    // ── Student Info Section ──
    let y = 46;
    doc.setFillColor(245, 247, 250);
    doc.roundedRect(margin, y, pageW - margin * 2, 18, 2, 2, "F");
    doc.setFillColor(59, 130, 246);
    doc.rect(margin, y, 3, 18, "F");

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(120, 120, 120);
    doc.text(L("Student", "ተማሪ"), margin + 7, y + 7);
    doc.text(L("Student ID", "የተማሪ መለያ"), margin + 70, y + 7);
    doc.text(L("Total Records", "ጠቅላላ መዛግብት"), margin + 130, y + 7);

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text(user?.name || "-", margin + 7, y + 14);
    doc.text(user?.studentId || user?.id || "-", margin + 70, y + 14);
    doc.text(String(history.length), margin + 130, y + 14);

    y += 26;

    // ── Summary Stat Boxes ──
    const breakfastCount = history.filter((r) => r.mealType?.toLowerCase() === "breakfast" || r.mealType?.toLowerCase() === "ቁርስ").length;
    const lunchCount = history.filter((r) => r.mealType?.toLowerCase() === "lunch" || r.mealType?.toLowerCase() === "ምሳ").length;
    const dinnerCount = history.filter((r) => r.mealType?.toLowerCase() === "dinner" || r.mealType?.toLowerCase() === "እራት").length;

    const boxW = (pageW - margin * 2 - 8) / 3;
    const boxH = 20;
    const statBoxes = [
      { label: L("Breakfast", "ቁርስ"), value: String(breakfastCount), color: [245, 158, 11] },
      { label: L("Lunch", "ምሳ"), value: String(lunchCount), color: [16, 185, 129] },
      { label: L("Dinner", "እራት"), value: String(dinnerCount), color: [99, 102, 241] },
    ];

    statBoxes.forEach((s, i) => {
      const bx = margin + i * (boxW + 4);
      doc.setFillColor(245, 247, 250);
      doc.roundedRect(bx, y, boxW, boxH, 2, 2, "F");
      doc.setFillColor(...s.color);
      doc.rect(bx, y, 3, boxH, "F");
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(120, 120, 120);
      doc.text(s.label, bx + 7, y + 7);
      doc.setFontSize(13);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 41, 59);
      doc.text(s.value, bx + 7, y + 15);
    });

    y += boxH + 10;

    // ── Meal History Table ──
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text(L("Meal History", "የምግብ ታሪክ"), margin, y);
    y += 2;
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(0.8);
    doc.line(margin, y, margin + 40, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [["#", L("Date", "ቀን"), L("Meal Type", "የምግብ አይነት"), L("Status", "ሁኔታ")]],
      body: history.length
        ? history.map((row, i) => [String(i + 1), row.date, row.mealType, row.status])
        : [["", L("No history found", "ታሪክ አልተገኘም"), "-", "-"]],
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
        0: { halign: "center", cellWidth: 12 },
        3: { halign: "center", fontStyle: "bold" },
      },
      margin: { left: margin, right: margin },
    });

    // ── Footer on every page ──
    const totalPages = doc.internal.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      const py = doc.internal.pageSize.getHeight();
      doc.setDrawColor(200, 205, 210);
      doc.setLineWidth(0.3);
      doc.line(margin, py - 14, pageW - margin, py - 14);
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(140, 140, 140);
      doc.text(L("Bahir Dar University Cafe Management System", "ባህር ዳር ዩኒቨርሲቲ የካፌ አስተዳደር ስርዓት"), margin, py - 9);
      doc.text(`${L("Page", "ገጽ")} ${p} / ${totalPages}`, pageW - margin - 20, py - 9);
      doc.text(`© ${new Date().getFullYear()}`, pageW - margin - 4, py - 4, { align: "right" });
    }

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

