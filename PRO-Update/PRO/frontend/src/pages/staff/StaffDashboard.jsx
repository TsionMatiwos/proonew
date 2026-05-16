import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../../components/Layout.jsx";
import { StatCard } from "../../components/Cards.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { API } from "../../services/api.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

export const StaffDashboard = () => {
  const navigate = useNavigate();
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [notifications, setNotifications] = useState([]);
  const [draft, setDraft] = useState({
    message: "",
    type: "info",
    audience: "cafe",
  });
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const today = [
    { student: L("Sample Student", "ምሳሌ ተማሪ"), mealType: L("Lunch", "ምሳ"), time: "12:05" },
    { student: L("Sample Student", "ምሳሌ ተማሪ"), mealType: L("Breakfast", "ቁርስ"), time: "07:32" },
  ];

  const loadNotifications = async () => {
    try {
      const res = await API.get("/staff/notifications", { params: { limit: 10 } });
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      // Keep dashboard usable even if notifications cannot load
      setSendError(getErrorMessage(err, L("Failed to load notifications.", "ማሳወቂያዎችን መጫን አልተሳካም።")));
      setNotifications([]);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const audienceLabel = (aud) => {
    if (aud === "admin") return L("Admins only", "አስተዳዳሪዎች ብቻ");
    return L("Cafe students only", "የካፌ ተማሪዎች ብቻ");
  };

  const sendNotification = async () => {
    if (!draft.message.trim()) return;
    setSending(true);
    setSendError("");
    try {
      await API.post("/staff/notifications", {
        message: draft.message,
        type: draft.type,
        audience: draft.audience,
      });
      setDraft({ message: "", type: "info", audience: "cafe" });
      await loadNotifications();
      alert(L("Notification sent successfully.", "ማሳወቂያው በትክክል ተልኳል።"));
    } catch (err) {
      setSendError(getErrorMessage(err, L("Failed to send notification.", "ማሳወቂያ መላክ አልተሳካም።")));
    } finally {
      setSending(false);
    }
  };

  return (
    <Layout title={L("Cafe Staff Dashboard", "የካፌ ሰራተኛ እይታ")}>
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard label={L("Served Today", "ዛሬ የተሰራ")} value="180" trend={L("Live counter", "የቀጥታ ቆጣሪ")} />
        <StatCard label={L("In Queue", "በተራ")} value="24" trend={L("Estimated queue size", "የተራ መጠን ግምት")} />
        <StatCard label={L("Mismatches", "የተቀየረ (ማመሳሰል)")} value="3" trend={L("Face mismatch cases", "በፊት ስምምነት አለመሆን")} />
      </div>

      {/* Biometric Systems Status */}
      <div className={`glass-panel rounded-2xl p-4 ${isDark ? "text-white" : "text-slate-700"}`}>
        <h3 className={`text-sm font-semibold mb-3 ${isDark ? "text-white" : "text-slate-900"}`}>
          {L("Available Verification Methods", "ይገኛሉ የማረጋገጫ ዘዴዎች")}
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className={`p-3 rounded-xl ${isDark ? "bg-primary-500/20" : "bg-primary-100"}`}>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">📷</span>
              <span className={`text-xs font-semibold ${isDark ? "text-primary-300" : "text-primary-700"}`}>
                {L("Face Recognition", "የፊት ተመሳሳይነት")}
              </span>
            </div>
            <p className={`text-[10px] ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              {L("Requires ID + Face scan", "መታወቂያ + የፊት ስካን ያስፈልጋል")}
            </p>
          </div>
          <div className={`p-3 rounded-xl ${isDark ? "bg-emerald-500/20" : "bg-emerald-100"}`}>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">👆</span>
              <span className={`text-xs font-semibold ${isDark ? "text-emerald-300" : "text-emerald-700"}`}>
                {L("Fingerprint (Auto-ID)", "የጣት አሻራ (ራስ-ሰር)")}
              </span>
            </div>
            <p className={`text-[10px] ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              {L("Only fingerprint needed - Auto identifies student", "የጣት አሻራ ብቻ ያስፈልጋል - ተማሪውን በራስ ሰር ያገናኛል")}
            </p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="glass-panel rounded-2xl p-4 space-y-3">
          <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Quick Actions", "ፈጣን ተግባራት")}
          </h3>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              onClick={() => navigate("/staff/verify")}
              className="btn-primary"
            >
              {L("Face Verify", "በፊት ማረጋገጥ")}
            </button>
            <button
              onClick={() => navigate("/staff/fingerprint-verify")}
              className="btn-primary bg-emerald-600 hover:bg-emerald-700"
            >
              {L("Fingerprint Verify (Auto-ID)", "በአሳቢ ማረጋገጥ (ራስ-ሰር)")}
            </button>
            <button
              onClick={() => navigate("/staff/register-special")}
              className="btn-primary bg-amber-500 hover:bg-amber-600"
            >
              {L("Register Special Case", "ልዩ ጉዳይ መመዝገብ")}
            </button>
            <button
              onClick={() => navigate("/staff/store")}
              className="btn-primary bg-teal-600 hover:bg-teal-700"
            >
              {L("Store & Supplies", "መጋዘን")}
            </button>
            <button
              onClick={() => navigate("/staff/today")}
              className="btn-primary bg-slate-800 hover:bg-slate-700"
            >
              {L("View Today Served", "ዛሬ የተሰሩትን ማየት")}
            </button>
          </div>
        </div>

        <div>
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-white" : "text-slate-900"}`}>
            {L("Today Served", "ዛሬ የተሰራ")}
          </h3>
          <SimpleTable
            columns={[
              { key: "student", label: L("Student", "ተማሪ") },
              { key: "mealType", label: L("Meal", "ምግብ") },
              { key: "time", label: L("Time", "ሰዓት") },
            ]}
            data={today}
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mt-4">
        <div className="glass-panel rounded-2xl p-4 space-y-3">
          <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Notify Students", "ተማሪዎችን ማሳወቅ")}
          </h3>
          <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L("Send time reminders and important announcements to students.", "የሰዓት አስታዋሾችን እና አስፈላጊ ማሳወቂያዎችን ወደ ተማሪዎች ላኩ።")}
          </p>

          <div className="grid md:grid-cols-2 gap-3">
            <div className="space-y-1 text-xs">
              <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Type", "ዓይነት")}</label>
              <select
                className="input"
                value={draft.type}
                onChange={(e) => setDraft({ ...draft, type: e.target.value })}
              >
                <option value="info">{L("Info", "መረጃ")}</option>
                <option value="warning">{L("Warning", "ማስጠንቀቂያ")}</option>
              </select>
            </div>
            <div className="space-y-1 text-xs">
              <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Audience", "ተቀባይ")}</label>
              <select
                className="input"
                value={draft.audience}
                onChange={(e) => setDraft({ ...draft, audience: e.target.value })}
              >
                <option value="cafe">{audienceLabel("cafe")}</option>
                <option value="admin">{audienceLabel("admin")}</option>
              </select>
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Message", "መልዕክት")}</label>
            <textarea
              className="input min-h-24 text-xs"
              value={draft.message}
              onChange={(e) => setDraft({ ...draft, message: e.target.value })}
              placeholder={L("e.g. Lunch time is 12:00–12:45. Please come early to avoid queue.", "ለምሳሌ፡ የምሳ ሰዓት 12:00–12:45 ነው። ለተራ መጠበቅ ከቀድሞ ይምጡ።")}
            />
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              disabled={sending}
              onClick={() =>
                setDraft({
                  ...draft,
                  audience: "cafe",
                  message: L("Lunch time is 12:00–12:45. Please come early to reduce queue time.", "የምሳ ሰዓት 12:00–12:45 ነው። ተራ ጊዜ ለመቀነስ ከቀድሞ ይምጡ።"),
                })
              }
              className="btn-primary"
            >
              {L("Lunch Reminder", "የምሳ አስታዋሽ")}
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={() =>
                setDraft({
                  ...draft,
                  message: L("Important update: Please follow staff instructions at the serving area.", "አስፈላጊ ማሻሻያ፡ በአገልግሎት ቦታ ላይ የሰራተኞችን መመሪያ ይከተሉ።"),
                })
              }
              className="btn-primary bg-amber-500 hover:bg-amber-600"
            >
              {L("Important Notice", "አስፈላጊ ማሳወቂያ")}
            </button>
          </div>

          <button
            type="button"
            disabled={sending}
            onClick={sendNotification}
            className="btn-primary w-full text-xs disabled:opacity-70"
          >
            {sending ? L("Sending...", "በመላክ ላይ...") : L("Send Notification", "ማሳወቂያ ላክ")}
          </button>

          {sendError && (
            <p className={`text-xs ${isDark ? "text-red-300" : "text-red-700"}`}>
              {sendError}
            </p>
          )}
        </div>

        <div>
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-white" : "text-slate-900"}`}>
            {L("Recent Notifications Sent", "በቅርብ የተላኩ ማሳወቂያዎች")}
          </h3>
          <SimpleTable
            columns={[
              { key: "message", label: L("Message", "መልዕክት") },
              {
                key: "type",
                label: L("Type", "ዓይነት"),
              },
              {
                key: "audience",
                label: L("Audience", "ተቀባይ"),
                formatter: () => audienceLabel(),
              },
              {
                key: "createdAt",
                label: L("Date", "ቀን"),
                formatter: (val) => new Date(val).toLocaleString(),
              },
            ]}
            data={notifications}
          />
        </div>
      </div>
    </Layout>
  );
};

