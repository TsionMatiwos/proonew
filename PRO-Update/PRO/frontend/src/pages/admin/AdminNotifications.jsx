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
  FiUser,
  FiUsers,
  FiTrash2,
  FiTrendingUp,
} from "react-icons/fi";

export const AdminNotifications = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [type, setType] = useState("info");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filter, setFilter] = useState("all");
  const [adminInbox, setAdminInbox] = useState([]);
  const [notifyWho, setNotifyWho] = useState({
    cafe: true,
    specialCafe: false,
    staff: false,
    admin: false,
    all: false,
  });
  const [stats, setStats] = useState({
    total: 0,
    today: 0,
    info: 0,
    warning: 0,
    success: 0,
    error: 0
  });

  useEffect(() => {
    fetchNotifications();
    fetchAdminInbox();
  }, []);

  const fetchAdminInbox = async () => {
    try {
      const res = await API.get("/admin/notifications/inbox", { params: { limit: 30 } });
      setAdminInbox(Array.isArray(res.data) ? res.data : []);
    } catch {
      setAdminInbox([]);
    }
  };

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      // Get notifications from both staff and admin sources
      const [staffRes, systemRes] = await Promise.all([
        API.get("/staff/notifications?limit=100").catch(() => ({ data: [] })),
        API.get("/admin/notifications?limit=100").catch(() => ({ data: [] }))
      ]);

      const staffNotifs = Array.isArray(staffRes.data) ? staffRes.data : [];
      const adminNotifs = Array.isArray(systemRes.data) ? systemRes.data : [];
      
      // Combine and sort by date
      const allNotifs = [...staffNotifs, ...adminNotifs].sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
      );

      setNotifications(allNotifs);

      // Calculate stats
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      setStats({
        total: allNotifs.length,
        today: allNotifs.filter(n => new Date(n.createdAt) >= today).length,
        info: allNotifs.filter(n => n.type === "info").length,
        warning: allNotifs.filter(n => n.type === "warning").length,
        success: allNotifs.filter(n => n.type === "success").length,
        error: allNotifs.filter(n => n.type === "error").length
      });
    } catch (err) {
      console.error(err);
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

    const audiences = [];
    if (notifyWho.cafe) audiences.push("cafe");
    if (notifyWho.specialCafe) audiences.push("special-cafe");
    if (notifyWho.staff) audiences.push("staff");
    if (notifyWho.admin) audiences.push("admin");
    if (notifyWho.all) audiences.push("all");

    if (audiences.length === 0) {
      setError(L("Select at least one option under Notify who?", "ከማንን ያሳውቃል እባክዎ ቢያንስ አንድ ይምረጡ።"));
      return;
    }

    try {
      setSending(true);
      setError("");
      setSuccess("");

      await API.post("/admin/notifications/broadcast", {
        message: message.trim(),
        type,
        audiences,
      });

      setSuccess(L("Notification sent successfully!", "ማሳወቂያ በተሳካ ሁኔታ ተልኳል!"));
      setMessage("");
      fetchNotifications();
      fetchAdminInbox();
    } catch (err) {
      setError(getErrorMessage(err, L("Failed to send notification", "ማሳወቂያ መላክ አልተሳካም")));
    } finally {
      setSending(false);
    }
  };

  const toggleNotify = (key) => {
    setNotifyWho((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDelete = async (id) => {
    if (!window.confirm(L("Delete this notification?", "ይህን ማሳወቂያ ይሰርዛሉ?"))) return;
    
    try {
      await API.delete(`/admin/notifications/${id}`);
      fetchNotifications();
      fetchAdminInbox();
    } catch (err) {
      console.error(err);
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

  const getTypeClass = (type) => {
    switch (type) {
      case "success": return isDark ? "bg-emerald-500/10 border-emerald-500/30" : "bg-emerald-50 border-emerald-200";
      case "warning": return isDark ? "bg-amber-500/10 border-amber-500/30" : "bg-amber-50 border-amber-200";
      case "error": return isDark ? "bg-red-500/10 border-red-500/30" : "bg-red-50 border-red-200";
      default: return isDark ? "bg-blue-500/10 border-blue-500/30" : "bg-blue-50 border-blue-200";
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (filter === "all") return true;
    return n.type === filter;
  });

  return (
    <Layout title={L("Cafe Notifications", "የካፌ ማሳወቂያዎች")}>
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-2">
            <FiBell className="w-5 h-5 text-blue-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Total Sent", "ጠቅላላ የተላኩ")}</span>
          </div>
          <p className="text-2xl font-bold text-blue-600">{stats.total}</p>
          <p className="text-xs text-slate-500">{L("notifications", "ማሳወቂያዎች")}</p>
        </div>
        <div className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-2">
            <FiTrendingUp className="w-5 h-5 text-emerald-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Today", "ዛሬ")}</span>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{stats.today}</p>
          <p className="text-xs text-slate-500">{L("sent today", "ዛሬ የተላኩ")}</p>
        </div>
        <div className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-2">
            <FiUsers className="w-5 h-5 text-purple-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Cafe Staff", "የካፌ ሰራተኞች")}</span>
          </div>
          <p className="text-2xl font-bold text-purple-600">{stats.info}</p>
          <p className="text-xs text-slate-500">{L("informed", "የተነገረ")}</p>
        </div>
        <div className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-2">
            <FiAlertCircle className="w-5 h-5 text-amber-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Alerts", "ማስጠንቀቂያዎች")}</span>
          </div>
          <p className="text-2xl font-bold text-amber-600">{stats.warning + stats.error}</p>
          <p className="text-xs text-slate-500">{L("warning/error", "ማስጠንቀቂያ/ስህተት")}</p>
        </div>
      </div>

      {adminInbox.length > 0 && (
        <div className={`mb-6 p-4 rounded-2xl ${isDark ? "bg-slate-800 border border-rose-900/40" : "bg-rose-50 border border-rose-200"}`}>
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-white" : "text-slate-900"}`}>
            {L("Administrative alerts (e.g. from cafe staff)", "የአስተዳደር ማስጠንቀቂያዎች (ለምሳሌ ከካፌ ሰራተኞች)")}
          </h3>
          <ul className="space-y-2 text-xs">
            {adminInbox.map((n) => (
              <li key={n._id} className={isDark ? "text-slate-200" : "text-slate-800"}>
                <span className="font-medium">{n.message}</span>
                <span className="text-slate-500 ml-2">
                  {new Date(n.createdAt).toLocaleString()} · {n.createdBy?.name || ""}
                </span>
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
              <FiUsers className="w-5 h-5 text-blue-500" />
            </div>
            <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {L("Notify Staff & Students", "ሰራተኞችን እና ተማሪዎችን ያሳውቁ")}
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

          <div className={`p-3 rounded-lg mb-4 ${isDark ? 'bg-blue-500/10 border border-blue-500/30' : 'bg-blue-50 border border-blue-200'}`}>
            <p className={`text-sm ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>
              <FiInfo className="w-4 h-4 inline mr-2" />
              {L(
                "Choose who should receive this announcement using the checklist below. You can combine multiple groups.",
                "ይህን ማስታወቂያ ማን እንደሚቀበል ከታች ካሉት ዝርዝር ይምረጡ። ከአንድ በላይ ምድብ ማዋሃድ ይቻላል።"
              )}
            </p>
          </div>

          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {L("Message", "መልእክት")}
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={L("Enter your announcement message for cafe users...", "ለካፌ ተጠቃሚዎች የማስታወቂያ መልእክትዎን ያስገቡ...")}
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
                <div className="grid grid-cols-2 gap-2">
                  {["info", "success", "warning", "error"].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={`p-2 rounded-lg text-xs font-medium transition ${
                        type === t
                          ? `${getTypeClass(t)} border-2`
                          : isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1">
                        {getTypeIcon(t)}
                        {L(t.charAt(0).toUpperCase() + t.slice(1), t === "info" ? "መረጃ" : t === "success" ? "ስኬት" : t === "warning" ? "ማስጠንቀቂያ" : "ስህተት")}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {L("Notify Who?", "ማንን ያሳውቃል?")}
                </label>
                <div className={`space-y-2 p-3 rounded-lg border ${isDark ? 'bg-slate-700 border-slate-600' : 'bg-slate-50 border-slate-200'}`}>
                  {[
                    { key: "cafe", label: L("Cafe students (regular)", "የካፌ ተማሪዎች (መደበኛ)") },
                    { key: "specialCafe", label: L("Special cafe students", "ልዩ ካፌ ተማሪዎች") },
                    { key: "staff", label: L("Cafe staff", "የካፌ ሰራተኞች") },
                    { key: "admin", label: L("Administrators", "አስተዳዳሪዎች") },
                    {
                      key: "all",
                      label: L("All of the above (no non-cafe)", "ሁሉም ከላይ (ያልካፌ ውጪ)"),
                    },
                  ].map(({ key, label }) => (
                    <label key={key} className={`flex items-center gap-2 text-xs cursor-pointer ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                      <input
                        type="checkbox"
                        checked={notifyWho[key]}
                        onChange={() => toggleNotify(key)}
                        className="rounded border-slate-400"
                      />
                      {label}
                    </label>
                  ))}
                </div>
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
            <div className="flex items-center gap-2">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className={`text-xs p-1.5 rounded-lg border ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`}
              >
                <option value="all">{L("All Types", "ሁሉም ዓይነቶች")}</option>
                <option value="info">{L("Info", "መረጃ")}</option>
                <option value="success">{L("Success", "ስኬት")}</option>
                <option value="warning">{L("Warning", "ማስጠንቀቂያ")}</option>
                <option value="error">{L("Error", "ስህተት")}</option>
              </select>
              <button
                onClick={() => {
                  fetchNotifications();
                  fetchAdminInbox();
                }}
                disabled={loading}
                className={`p-2 rounded-lg ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-100'} transition`}
              >
                <FiRefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <FiRefreshCw className="w-6 h-6 animate-spin text-blue-500" />
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className={`text-center py-8 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                <FiUsers className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>{L("No notifications sent yet", "እስካሁን ምንም ማሳወቂያ አልተላከም")}</p>
                <p className="text-xs mt-1">{L("Send to cafe staff and cafe students", "ለካፌ ሰራተኞች እና ለካፌ ተማሪዎች ይላኩ")}</p>
              </div>
            ) : (
              filteredNotifications.map((notif) => (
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
                      <div className="flex items-center gap-3 mt-2 text-xs text-slate-500 flex-wrap">
                        <span className="flex items-center gap-1">
                          <FiClock className="w-3 h-3" />
                          {new Date(notif.createdAt).toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <FiUser className="w-3 h-3" />
                          {notif.createdBy?.name || notif.createdBy?.role || L("System", "ስርዓት")}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full ${
                          notif.audience === 'all' 
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300' 
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'
                        }`}>
                          <FiUsers className="w-3 h-3 inline mr-1" />
                          {notif.audience}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(notif._id)}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 transition"
                      title={L("Delete", "ሰርዝ")}
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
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
