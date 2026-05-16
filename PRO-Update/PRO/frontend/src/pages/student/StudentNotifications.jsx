import React, { useState, useEffect } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { 
  FiBell, 
  FiInfo, 
  FiAlertCircle, 
  FiCheckCircle, 
  FiXCircle,
  FiRefreshCw,
  FiClock,
  FiUser,
  FiCheck
} from "react-icons/fi";

export const StudentNotifications = () => {
  const isDark = useDarkMode();
  const { lang, t } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [readNotifications, setReadNotifications] = useState(() => {
    const saved = localStorage.getItem("readNotifications");
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await API.get("/student/notifications");
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, L("Failed to load notifications", "ማሳወቂያዎችን መጫን አልተሳካም")));
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = (id) => {
    const updated = [...readNotifications, id];
    setReadNotifications(updated);
    localStorage.setItem("readNotifications", JSON.stringify(updated));
  };

  const markAllAsRead = () => {
    const allIds = notifications.map((n, i) => n.id || i);
    setReadNotifications(allIds);
    localStorage.setItem("readNotifications", JSON.stringify(allIds));
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "success": return <FiCheckCircle className="w-6 h-6 text-emerald-500" />;
      case "warning": return <FiAlertCircle className="w-6 h-6 text-amber-500" />;
      case "error": return <FiXCircle className="w-6 h-6 text-red-500" />;
      default: return <FiInfo className="w-6 h-6 text-blue-500" />;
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

  const getTypeLabel = (type) => {
    switch (type) {
      case "success": return L("Success", "ስኬት");
      case "warning": return L("Warning", "ማስጠንቀቂያ");
      case "error": return L("Error", "ስህተት");
      default: return L("Info", "መረጃ");
    }
  };

  const unreadCount = notifications.filter((n, i) => !readNotifications.includes(n.id || i)).length;

  return (
    <Layout title={L("Notifications", "ማሳወቂያዎች")}>
      <div className={`p-6 rounded-2xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="p-3 rounded-xl bg-purple-500/20">
                <FiBell className="w-6 h-6 text-purple-500" />
              </div>
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
                  {unreadCount}
                </span>
              )}
            </div>
            <div>
              <h2 className={`font-semibold text-xl ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {L("My Notifications", "የእኔ ማሳወቂያዎች")}
              </h2>
              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {unreadCount > 0 
                  ? L(`You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`, `${unreadCount} ያልተነበቡ ማሳወቂያዎች አሉዎት`)
                  : L("No new notifications", "አዲስ ማሳወቂያዎች የሉም")
                }
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} transition`}
              >
                <FiCheck className="w-4 h-4 inline mr-1" />
                {L("Mark all read", "ሁሉንም አንብብ")}
              </button>
            )}
            <button
              onClick={fetchNotifications}
              disabled={loading}
              className={`p-2 rounded-lg ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-100'} transition`}
            >
              <FiRefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600">
            {error}
          </div>
        )}

        {/* Notifications List */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <FiRefreshCw className="w-8 h-8 animate-spin text-blue-500" />
            </div>
          ) : notifications.length === 0 ? (
            <div className={`text-center py-12 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                <FiBell className="w-10 h-10 opacity-50" />
              </div>
              <p className="text-lg font-medium">{L("No notifications yet", "እስካሁን ምንም ማሳወቂያዎች የሉም")}</p>
              <p className="text-sm mt-1">{L("Check back later for updates from cafe staff", "ከካፌ ሰራተኞች ዝማሜዎችን ለማግኘት በኋላ ይመለሱ")}</p>
            </div>
          ) : (
            notifications.map((notif, index) => {
              const id = notif.id || index;
              const isRead = readNotifications.includes(id);
              
              return (
                <div
                  key={id}
                  onClick={() => markAsRead(id)}
                  className={`p-4 rounded-xl border transition cursor-pointer ${getTypeClass(notif.type)} ${
                    isRead ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      {getTypeIcon(notif.type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium mb-2 ${
                            notif.type === 'success' ? 'bg-emerald-100 text-emerald-700' :
                            notif.type === 'warning' ? 'bg-amber-100 text-amber-700' :
                            notif.type === 'error' ? 'bg-red-100 text-red-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {getTypeLabel(notif.type)}
                          </span>
                          <p className={`text-base ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                            {notif.message}
                          </p>
                        </div>
                        {!isRead && (
                          <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-2" />
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <FiClock className="w-3 h-3" />
                          {notif.date ? new Date(notif.date).toLocaleString() : L("Just now", "አሁን")}
                        </span>
                        <span className="flex items-center gap-1">
                          <FiUser className="w-3 h-3" />
                          {notif.source === 'staff' ? L("Cafe Staff", "የካፌ ሰራተኛ") : L("System", "ስርዓት")}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Layout>
  );
};
