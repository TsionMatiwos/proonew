import React, { useState, useEffect } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { 
  FiBell, 
  FiSend, 
  FiInfo, 
  FiAlertCircle, 
  FiCheckCircle, 
  FiXCircle,
  FiRefreshCw,
  FiClock,
  FiUser
} from "react-icons/fi";

export const StaffNotifications = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [type, setType] = useState("info");
  const [audience, setAudience] = useState("cafe");
  const [staffInbox, setStaffInbox] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchNotifications();
    fetchStaffInbox();
  }, []);

  const fetchStaffInbox = async () => {
    try {
      const res = await API.get("/staff/notifications/inbox", { params: { limit: 20 } });
      setStaffInbox(Array.isArray(res.data) ? res.data : []);
    } catch {
      setStaffInbox([]);
    }
  };

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await API.get("/staff/notifications");
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, L("Failed to load notifications", "ማሳወቂያዎችን መጫን አልተሳካም")));
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!message.trim()) {
      setError(L("Message is required", "መልእክት ያስፈልጋል"));
      return;
    }

    try {
      setSending(true);
      setError("");
      setSuccess("");

      await API.post("/staff/notifications", {
        message: message.trim(),
        type,
        audience
      });

      setSuccess(L("Notification sent successfully!", "ማሳወቂያ በተሳካ ሁኔታ ተልኳል!"));
      setMessage("");
      fetchNotifications();
      fetchStaffInbox();
    } catch (err) {
      setError(getErrorMessage(err, L("Failed to send notification", "ማሳወቂያ መላክ አልተሳካም")));
    } finally {
      setSending(false);
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "success": return <FiCheckCircle className="w-5 h-5 text-emerald-500" />;
      case "warning": return <FiAlertCircle className="w-5 h-5 text-amber-500" />;
      case "error": return <FiXCircle className="w-5 h-5 text-red-500" />;
      default: return <FiInfo className="w-5 h-5 text-blue-500" />;
    }
  };

  const audienceLabel = (aud) => {
    if (aud === "admin") return L("Admins only", "አስተዳዳሪዎች ብቻ");
    if (aud === "cafe") return L("Cafe students only", "የካፌ ተማሪዎች ብቻ");
    return aud || "";
  };

  const getTypeClass = (type) => {
    switch (type) {
      case "success": return isDark ? "bg-emerald-500/10 border-emerald-500/30" : "bg-emerald-50 border-emerald-200";
      case "warning": return isDark ? "bg-amber-500/10 border-amber-500/30" : "bg-amber-50 border-amber-200";
      case "error": return isDark ? "bg-red-500/10 border-red-500/30" : "bg-red-50 border-red-200";
      default: return isDark ? "bg-blue-500/10 border-blue-500/30" : "bg-blue-50 border-blue-200";
    }
  };

  return (
    <Layout title={L("Notifications", "ማሳወቂያዎች")}>
      {staffInbox.length > 0 && (
        <div className={`mb-6 p-4 rounded-2xl ${isDark ? "bg-slate-800 border border-slate-600" : "bg-amber-50 border border-amber-200"}`}>
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-white" : "text-slate-900"}`}>
            {L("For cafe staff (from administrators)", "ለካፌ ሰራተኞች (ከአስተዳዳሪዎች)")}
          </h3>
          <ul className="space-y-2 text-xs">
            {staffInbox.map((n) => (
              <li key={n._id} className={isDark ? "text-slate-200" : "text-slate-700"}>
                <span className="font-medium">{n.message}</span>
                <span className="text-slate-500 ml-2">{new Date(n.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Send Notification Form */}
        <div className={`p-6 rounded-2xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <FiSend className="w-5 h-5 text-blue-500" />
            </div>
            <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {L("Send Notification", "ማሳወቂያ ላክ")}
            </h2>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-sm">
              {success}
            </div>
          )}

          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {L("Message", "መልእክት")}
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={L("Enter your notification message...", "የማሳወቂያ መልእክትዎን ያስገቡ...")}
                className={`w-full p-3 rounded-lg border ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'} focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                rows={4}
                maxLength={600}
              />
              <p className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                {message.length}/600 {L("characters", "ፊደላት")}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {L("Type", "ዓይነት")}
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className={`w-full p-2 rounded-lg border ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`}
                >
                  <option value="info">{L("Info", "መረጃ")}</option>
                  <option value="success">{L("Success", "ስኬት")}</option>
                  <option value="warning">{L("Warning", "ማስጠንቀቂያ")}</option>
                  <option value="error">{L("Error", "ስህተት")}</option>
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {L("Audience", "ተመልካቾች")}
                </label>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className={`w-full p-2 rounded-lg border ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`}
                >
                  <option value="cafe">{L("Cafe students only", "የካፌ ተማሪዎች ብቻ")}</option>
                  <option value="admin">{L("Administrators only", "አስተዳዳሪዎች ብቻ")}</option>
                </select>
                <p className={`text-[10px] mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {L("Use administrators for supply shortages and similar internal alerts.", "ለአቅርቦት እጥረትና ሌሎች የውስጥ ማስጠንቀቂያዎች አስተዳዳሪዎችን ይምረጡ።")}
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={sending || !message.trim()}
              className="w-full py-3 px-4 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-400 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
            >
              {sending ? (
                <>
                  <FiRefreshCw className="w-5 h-5 animate-spin" />
                  {L("Sending...", "በመላክ ላይ...")}
                </>
              ) : (
                <>
                  <FiSend className="w-5 h-5" />
                  {L("Send Notification", "ማሳወቂያ ላክ")}
                </>
              )}
            </button>
          </form>
        </div>

        {/* Notification History */}
        <div className={`p-6 rounded-2xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <FiBell className="w-5 h-5 text-purple-500" />
              </div>
              <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {L("Sent Notifications", "የተላኩ ማሳወቂያዎች")}
              </h2>
            </div>
            <button
              onClick={() => {
                fetchNotifications();
                fetchStaffInbox();
              }}
              disabled={loading}
              className={`p-2 rounded-lg ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-100'} transition`}
            >
              <FiRefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <FiRefreshCw className="w-6 h-6 animate-spin text-blue-500" />
              </div>
            ) : notifications.length === 0 ? (
              <div className={`text-center py-8 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                <FiBell className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>{L("No notifications sent yet", "እስካሁን ምንም ማሳወቂያ አልተላከም")}</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif._id}
                  className={`p-4 rounded-xl border ${getTypeClass(notif.type)}`}
                >
                  <div className="flex items-start gap-3">
                    {getTypeIcon(notif.type)}
                    <div className="flex-1">
                      <p className={`text-sm ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                        {notif.message}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <FiClock className="w-3 h-3" />
                          {new Date(notif.createdAt).toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <FiUser className="w-3 h-3" />
                          {notif.createdBy?.name || L("Staff", "ሰራተኛ")}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full ${
                          notif.audience === 'admin'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-blue-100 text-blue-700'
                        }`}>
                          {audienceLabel(notif.audience)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};
