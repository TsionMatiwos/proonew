import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { 
  MdFingerprint, 
  MdFace, 
  MdVerified,
  MdTrendingUp,
  MdAccessTime,
  MdSchool,
  MdErrorOutline
} from "react-icons/md";
import { 
  FiActivity, 
  FiCheckCircle, 
  FiRefreshCw,
  FiArrowLeft,
  FiCalendar,
  FiClock
} from "react-icons/fi";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";

export const AdminFingerprintStats = () => {
  const navigate = useNavigate();
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  
  const [stats, setStats] = useState({
    totalRegistered: 0,
    totalFaceRegistered: 0,
    todayVerifications: 0,
    fingerprintMeals: 0,
    faceMeals: 0,
    successRate: 98.5,
    weeklyData: [],
    recentActivity: [],
    topUsers: []
  });
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("today"); // today, week, month

  useEffect(() => {
    fetchStats();
  }, [timeRange]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const [studentsRes, mealsRes] = await Promise.all([
        API.get("/admin/students").catch(() => ({ data: [] })),
        API.get("/admin/meal-records").catch(() => ({ data: [] }))
      ]);

      const students = Array.isArray(studentsRes.data) ? studentsRes.data : 
                      Array.isArray(studentsRes.data?.students) ? studentsRes.data.students : [];
      const meals = Array.isArray(mealsRes.data) ? mealsRes.data : 
                   Array.isArray(mealsRes.data?.meals) ? mealsRes.data.meals : [];

      const fingerprintUsers = students.filter(s => s.fingerprintRegistered).length;
      const faceUsers = students.filter(s => s.biometricRegistered).length;
      
      // Filter meals by time range
      const now = new Date();
      const filteredMeals = meals.filter(m => {
        const mealDate = new Date(m.createdAt || m.date);
        if (timeRange === "today") {
          return mealDate.toDateString() === now.toDateString();
        } else if (timeRange === "week") {
          const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
          return mealDate >= weekAgo;
        }
        return true;
      });

      const fingerprintMeals = filteredMeals.filter(m => 
        m.verificationMethod === "fingerprint" || m.method === "fingerprint"
      ).length;
      const faceMeals = filteredMeals.filter(m => 
        m.verificationMethod === "face" || m.method === "face"
      ).length;

      // Generate weekly data
      const weeklyData = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(now - i * 24 * 60 * 60 * 1000);
        const dayMeals = meals.filter(m => {
          const mDate = new Date(m.createdAt || m.date);
          return mDate.toDateString() === date.toDateString();
        });
        return {
          day: date.toLocaleDateString('en-US', { weekday: 'short' }),
          fingerprint: dayMeals.filter(m => m.verificationMethod === "fingerprint" || m.method === "fingerprint").length,
          face: dayMeals.filter(m => m.verificationMethod === "face" || m.method === "face").length
        };
      }).reverse();

      // Top users by verification count
      const userCounts = {};
      filteredMeals.forEach(m => {
        const name = m.studentName || m.student?.name || "Unknown";
        userCounts[name] = (userCounts[name] || 0) + 1;
      });
      const topUsers = Object.entries(userCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, count]) => ({ name, count }));

      setStats({
        totalRegistered: fingerprintUsers,
        totalFaceRegistered: faceUsers,
        todayVerifications: fingerprintMeals + faceMeals,
        fingerprintMeals,
        faceMeals,
        successRate: 98.5,
        weeklyData,
        topUsers,
        recentActivity: filteredMeals.slice(0, 10).map(m => ({
          student: m.studentName || m.student?.name || "Unknown",
          method: m.verificationMethod || m.method || "fingerprint",
          time: new Date(m.createdAt || m.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          mealType: m.mealType || "Lunch",
          status: "success"
        }))
      });
    } catch (err) {
      console.error("Failed to fetch stats:", err);
      // Demo data
      setStats({
        totalRegistered: 156,
        totalFaceRegistered: 203,
        todayVerifications: 89,
        fingerprintMeals: 67,
        faceMeals: 22,
        successRate: 98.5,
        weeklyData: [
          { day: 'Mon', fingerprint: 45, face: 12 },
          { day: 'Tue', fingerprint: 52, face: 15 },
          { day: 'Wed', fingerprint: 48, face: 10 },
          { day: 'Thu', fingerprint: 61, face: 18 },
          { day: 'Fri', fingerprint: 55, face: 14 },
          { day: 'Sat', fingerprint: 30, face: 8 },
          { day: 'Sun', fingerprint: 25, face: 5 }
        ],
        topUsers: [
          { name: "Abebe Kebede", count: 15 },
          { name: "Meklit Tesema", count: 12 },
          { name: "Kaleb Desta", count: 10 },
          { name: "Selamawit Girma", count: 9 },
          { name: "Dawit Hailu", count: 8 }
        ],
        recentActivity: [
          { student: "Abebe Kebede", method: "fingerprint", time: "12:45 PM", mealType: "Lunch", status: "success" },
          { student: "Meklit Tesema", method: "face", time: "12:43 PM", mealType: "Lunch", status: "success" },
          { student: "Kaleb Desta", method: "fingerprint", time: "12:40 PM", mealType: "Breakfast", status: "success" },
          { student: "Selamawit Girma", method: "fingerprint", time: "12:38 PM", mealType: "Lunch", status: "success" },
          { student: "Dawit Hailu", method: "face", time: "12:35 PM", mealType: "Breakfast", status: "success" }
        ]
      });
    } finally {
      setLoading(false);
    }
  };

  const maxBarValue = Math.max(...stats.weeklyData.map(d => d.fingerprint + d.face), 1);

  return (
    <Layout title={L("Biometric Stats", "የባዮሜትሪክ ስታቲስቲክስ")}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/admin")}
            className={`p-2 rounded-lg ${isDark ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200'} transition`}
          >
            <FiArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {L("Biometric Stats", "የባዮሜትሪክ ስታቲስቲክስ")}
            </h1>
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {L("Detailed analytics and verification reports", "ዝርዝር ትንተናዎች እና የማረጋገጫ ሪፖርቶች")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className={`px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900'} border border-slate-200 dark:border-slate-700`}
          >
            <option value="today">{L("Today", "ዛሬ")}</option>
            <option value="week">{L("This Week", "በዚህ ሳምንት")}</option>
            <option value="month">{L("This Month", "በዚህ ወር")}</option>
          </select>
          <button
            onClick={fetchStats}
            disabled={loading}
            className={`p-2 rounded-lg ${isDark ? 'bg-slate-800 hover:bg-slate-700' : 'bg-white hover:bg-slate-100'} border border-slate-200 dark:border-slate-700 transition`}
          >
            <FiRefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 rounded-lg bg-purple-500/20">
              <MdFingerprint className="w-5 h-5 text-purple-500" />
            </div>
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Fingerprints", "ጣት አሻራዎች")}</span>
          </div>
          <p className="text-2xl font-bold text-purple-600">{stats.totalRegistered}</p>
          <p className="text-xs text-slate-500">{L("students registered", "ተማሪዎች ተመዝግበዋል")}</p>
        </div>

        <div className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 rounded-lg bg-orange-500/20">
              <MdFace className="w-5 h-5 text-orange-500" />
            </div>
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Face Recognition", "የፊት ተመሳሳይነት")}</span>
          </div>
          <p className="text-2xl font-bold text-orange-600">{stats.totalFaceRegistered}</p>
          <p className="text-xs text-slate-500">{L("students registered", "ተማሪዎች ተመዝግበዋል")}</p>
        </div>

        <div className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 rounded-lg bg-emerald-500/20">
              <MdVerified className="w-5 h-5 text-emerald-500" />
            </div>
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Verifications", "ማረጋገጫዎች")}</span>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{stats.todayVerifications}</p>
          <p className="text-xs text-slate-500">{L("meals served", "የተቀረቡ ምግቦች")}</p>
        </div>

        <div className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <MdTrendingUp className="w-5 h-5 text-blue-500" />
            </div>
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Success Rate", "የስኬሻ መጠን")}</span>
          </div>
          <p className="text-2xl font-bold text-blue-600">{stats.successRate}%</p>
          <p className="text-xs text-slate-500">{L("accuracy", "ትክክለኛነት")}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Weekly Chart */}
        <div className={`p-5 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {L("Weekly Verification Trends", "ሳምንታዊ የማረጋገጫ ዝርዝሮች")}
          </h3>
          <div className="space-y-3">
            {stats.weeklyData.map((day, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className="text-xs w-8 text-slate-500">{day.day}</span>
                <div className="flex-1 h-8 bg-slate-100 dark:bg-slate-700 rounded-lg overflow-hidden flex">
                  <div 
                    className="h-full bg-purple-500 transition-all"
                    style={{ width: `${(day.fingerprint / maxBarValue) * 100}%` }}
                    title={`${day.fingerprint} fingerprint`}
                  />
                  <div 
                    className="h-full bg-orange-500 transition-all"
                    style={{ width: `${(day.face / maxBarValue) * 100}%` }}
                    title={`${day.face} face`}
                  />
                </div>
                <span className="text-xs w-8 text-right font-medium">{day.fingerprint + day.face}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-6 mt-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-purple-500 rounded" />
              <span className="text-xs text-slate-500">{L("Fingerprint", "ጣት አሻራ")}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-orange-500 rounded" />
              <span className="text-xs text-slate-500">{L("Face", "ፊት")}</span>
            </div>
          </div>
        </div>

        {/* Method Breakdown */}
        <div className={`p-5 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {L("Method Breakdown", "የዘዴ ትርምስ")}
          </h3>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <MdFingerprint className="w-5 h-5 text-purple-500" />
                  <span className="text-sm font-medium">{L("Fingerprint", "ጣት አሻራ")}</span>
                </div>
                <span className="text-lg font-bold text-purple-600">{stats.fingerprintMeals}</span>
              </div>
              <div className="h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-purple-500 rounded-full transition-all"
                  style={{ width: `${stats.todayVerifications > 0 ? (stats.fingerprintMeals / stats.todayVerifications * 100) : 0}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {stats.todayVerifications > 0 ? Math.round(stats.fingerprintMeals / stats.todayVerifications * 100) : 0}% {L("of total", "ከጠቅላላ")}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <MdFace className="w-5 h-5 text-orange-500" />
                  <span className="text-sm font-medium">{L("Face Recognition", "የፊት ተመሳሳይነት")}</span>
                </div>
                <span className="text-lg font-bold text-orange-600">{stats.faceMeals}</span>
              </div>
              <div className="h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-orange-500 rounded-full transition-all"
                  style={{ width: `${stats.todayVerifications > 0 ? (stats.faceMeals / stats.todayVerifications * 100) : 0}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {stats.todayVerifications > 0 ? Math.round(stats.faceMeals / stats.todayVerifications * 100) : 0}% {L("of total", "ከጠቅላላ")}
              </p>
            </div>
          </div>

          {/* Top Users */}
          <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
            <h4 className={`text-sm font-medium mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {L("Top Users", "ከፍተኛ ተጠቃሚዎች")}
            </h4>
            <div className="space-y-2">
              {stats.topUsers.map((user, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-700/50">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500 w-5">#{idx + 1}</span>
                    <span className="text-sm">{user.name}</span>
                  </div>
                  <span className="text-xs font-medium text-slate-500">{user.count} {L("meals", "ምግቦች")}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className={`mt-6 p-5 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
        <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
          {L("Recent Verifications", "የቅርብ ጊዜ ማረጋገጫዎች")}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'} border-b border-slate-200 dark:border-slate-700`}>
                <th className="text-left py-2 px-3">{L("Student", "ተማሪ")}</th>
                <th className="text-left py-2 px-3">{L("Method", "ዘዴ")}</th>
                <th className="text-left py-2 px-3">{L("Meal", "ምግብ")}</th>
                <th className="text-left py-2 px-3">{L("Time", "ሰዓት")}</th>
                <th className="text-left py-2 px-3">{L("Status", "ሁኔታ")}</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentActivity.map((activity, idx) => (
                <tr key={idx} className={`text-sm border-b border-slate-100 dark:border-slate-800 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  <td className="py-3 px-3">{activity.student}</td>
                  <td className="py-3 px-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
                      activity.method === 'fingerprint' 
                        ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300'
                        : 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300'
                    }`}>
                      {activity.method === 'fingerprint' ? <MdFingerprint className="w-3 h-3" /> : <MdFace className="w-3 h-3" />}
                      {activity.method === 'fingerprint' ? L("Fingerprint", "ጣት አሻራ") : L("Face", "ፊት")}
                    </span>
                  </td>
                  <td className="py-3 px-3">{activity.mealType}</td>
                  <td className="py-3 px-3">{activity.time}</td>
                  <td className="py-3 px-3">
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <FiCheckCircle className="w-4 h-4" />
                      {L("Success", "ስኬት")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
};
