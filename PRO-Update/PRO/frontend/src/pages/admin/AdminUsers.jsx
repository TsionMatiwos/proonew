import React, { useState, useEffect } from "react";
import { Layout } from "../../components/Layout.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { checkPasswordStrong } from "../../utils/passwordStrength.js";
import { 
  FiSearch, 
  FiFilter, 
  FiPlus, 
  FiUserCheck, 
  FiUserX, 
  FiEdit2, 
  FiTrash2,
  FiRefreshCw,
  FiUsers,
  FiShield,
  FiCoffee,
  FiMoreVertical,
  FiX
} from "react-icons/fi";
import { MdAdminPanelSettings, MdSchool, MdWork } from "react-icons/md";

export const AdminUsers = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState("");
  const [filterDepartment, setFilterDepartment] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [metaDepartments, setMetaDepartments] = useState([]);
  const [metaYears, setMetaYears] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [viewMode, setViewMode] = useState("grid");
  const [showForm, setShowForm] = useState(false);
  const [passwordCheck, setPasswordCheck] = useState(() => checkPasswordStrong(""));
  const [stats, setStats] = useState({
    total: 0,
    admins: 0,
    staff: 0,
    students: 0,
    cafeStudents: 0,
    specialCases: 0
  });
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "Student",
    isCafeStudent: true,
  });

  useEffect(() => {
    fetchUsers();
  }, [filterRole, filterDepartment, filterYear]);

  useEffect(() => {
    (async () => {
      try {
        const res = await API.get("/admin/users/meta");
        setMetaDepartments(res.data?.departments || []);
        setMetaYears(res.data?.years || []);
      } catch {
        setMetaDepartments([]);
        setMetaYears([]);
      }
    })();
  }, []);

  useEffect(() => {
    setPasswordCheck(checkPasswordStrong(form.password));
  }, [form.password]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = { page: 1, limit: 200 };
      if (filterRole) params.role = filterRole;
      if (filterDepartment) params.department = filterDepartment;
      if (filterYear) params.year = filterYear;
      const res = await API.get("/admin/users", { params });
      const payload = res?.data;
      const usersArr = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.users)
          ? payload.users
          : [];
      setUsers(usersArr);
      
      const total = payload?.pagination?.total ?? usersArr.length;
      setStats({
        total,
        admins: usersArr.filter(u => u.role === "Admin").length,
        staff: usersArr.filter(u => u.role === "CafeStaff").length,
        students: usersArr.filter(u => u.role === "Student").length,
        cafeStudents: usersArr.filter(u => u.role === "Student" && u.isCafeStudent && !u.isSpecialCase).length,
        specialCases: usersArr.filter(u => u.role === "Student" && u.isSpecialCase).length
      });
    } catch (err) {
      alert(getErrorMessage(err, L("Failed to load users.", "ተጠቃሚዎችን ማስጫን አልተሳካም።")));
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      alert(L("Error: Name, email, and password are required.", "ስህተት: ስም፣ ኢሜይል እና የይለፍ ቃል ያስፈልጋሉ።"));
      return;
    }
    if (!passwordCheck.valid) {
      alert(`Error: ${passwordCheck.feedback}`);
      return;
    }
    try {
      await API.post("/admin/users", form);
      setForm({ name: "", email: "", password: "", role: "Student", isCafeStudent: true });
      setShowForm(false);
      alert(L("User created successfully.", "ተጠቃሚ በተሳካ ሁኔታ ተፈጥሯል።"));
      fetchUsers();
    } catch (err) {
      alert(getErrorMessage(err, L("Failed to create user.", "ተጠቃሚ መፍጠር አልተሳካም።")));
    }
  };

  const handleToggleStatus = async (userId, currentStatus) => {
    try {
      const newStatus = currentStatus === "active" ? "inactive" : "active";
      await API.patch(`/admin/users/${userId}/status`, { status: newStatus });
      alert(L(`User is now ${newStatus === "active" ? "Active" : "Inactive"}.`, `ተጠቃሚው አሁን ${newStatus === "active" ? "ንቁ" : "ዝግ"} ነው።`));
      fetchUsers();
    } catch (err) {
      alert(getErrorMessage(err, L("Failed to update status.", "ሁኔታን ማዘመን አልተሳካም።")));
    }
  };

  const normalizedUsers = Array.isArray(users) ? users : [];

  const getUserTypeLabel = (u) => {
    if (!u) return "";
    if (u.role !== "Student") return u.role || "";

    if (u.isSpecialCase && u.isCafeStudent) return L("Special Cafe", "ልዩ ካፌ");
    if (u.isCafeStudent) return L("Cafe", "ካፌ");
    return L("Non-Cafe", "ያልሆነ ካፌ");
  };

  const filteredUsers = normalizedUsers.filter((u) => {
    if (filterRole && u.role !== filterRole) return false;
    if (filterDepartment && (u.department || "") !== filterDepartment) return false;
    if (filterYear && (u.year || "") !== filterYear) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;

    const userTypeLabel = getUserTypeLabel(u);
    const haystack = [
      u.name,
      u.email,
      u.studentId,
      u.registrarId,
      u.role,
      u.status,
      userTypeLabel,
      u.defaultLoginPassword,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  const selectedSet = new Set(selectedUserIds);
  const filteredIds = filteredUsers.map((u) => u._id).filter(Boolean);
  const isAllSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedSet.has(id));

  const toggleRowSelected = (id, checked) => {
    setSelectedUserIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return Array.from(next);
    });
  };

  const toggleSelectAll = (checked) => {
    setSelectedUserIds((prev) => {
      const next = new Set(prev);
      if (checked) filteredIds.forEach((id) => next.add(id));
      else filteredIds.forEach((id) => next.delete(id));
      return Array.from(next);
    });
  };

  const handleBulkDeactivate = async () => {
    const ids = selectedUserIds.filter(Boolean);
    if (ids.length === 0) return;
    if (!window.confirm(L("Deactivate all selected users?", "ምርጫ የተደረጉ ተጠቃሚዎችን ዝጋ?"))) return;
    try {
      await Promise.all(ids.map((id) => API.patch(`/admin/users/${id}/status`, { status: "inactive" })));
      setSelectedUserIds([]);
      fetchUsers();
      alert(L("Selected users deactivated.", "ምርጫ የተደረጉ ተጠቃሚዎች ተዝግገዋል።"));
    } catch (err) {
      alert(getErrorMessage(err, L("Bulk deactivate failed.", "በአንድ ጊዜ ማቆም አልተሳካም።")));
    }
  };

  const handleDeleteUsers = async (ids) => {
    const validIds = Array.from(new Set((Array.isArray(ids) ? ids : []).filter(Boolean)));
    if (validIds.length === 0) return;
    const ok = window.confirm(L("Are you sure you want to delete selected users?", "በእርግጥ ትሰርዛላችሁ ትፈልጋላችሁ?"));
    if (!ok) return;

    try {
      try {
        // Some environments/proxies drop DELETE bodies; prefer POST fallback endpoint first.
        await API.post("/admin/users/delete", { ids: validIds });
      } catch (bulkErr) {
        // Fallback for environments where bulk delete route isn't available yet.
        if (bulkErr?.response?.status === 404) {
          await Promise.all(validIds.map((id) => API.delete(`/admin/users/${id}`)));
        } else {
          throw bulkErr;
        }
      }
      setSelectedUserIds([]);
      fetchUsers();
      alert(L("User(s) deleted successfully.", "ተጠቃሚ(ዎች) በትክክል ተሰርዘዋል።"));
    } catch (err) {
      alert(getErrorMessage(err, L("Failed to delete users.", "ተጠቃሚዎችን መሰረዝ አልተሳካም።")));
    }
  };

  return (
    <Layout title={L("User Management", "የተጠቃሚ አስተዳደር")}>
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <div className={`rounded-xl p-4 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-1">
            <FiUsers className="w-5 h-5 text-blue-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Total", "ጠቅላላ")}</span>
          </div>
          <p className="text-2xl font-bold text-blue-600">{stats.total}</p>
        </div>
        <div className={`rounded-xl p-4 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-1">
            <MdAdminPanelSettings className="w-5 h-5 text-red-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Admins", "አስተዳዳሪዎች")}</span>
          </div>
          <p className="text-2xl font-bold text-red-600">{stats.admins}</p>
        </div>
        <div className={`rounded-xl p-4 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-1">
            <MdWork className="w-5 h-5 text-amber-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Staff", "ሰራተኞች")}</span>
          </div>
          <p className="text-2xl font-bold text-amber-600">{stats.staff}</p>
        </div>
        <div className={`rounded-xl p-4 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-1">
            <MdSchool className="w-5 h-5 text-emerald-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Students", "ተማሪዎች")}</span>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{stats.students}</p>
        </div>
        <div className={`rounded-xl p-4 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-1">
            <FiCoffee className="w-5 h-5 text-purple-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Cafe", "ካፌ")}</span>
          </div>
          <p className="text-2xl font-bold text-purple-600">{stats.cafeStudents}</p>
        </div>
        <div className={`rounded-xl p-4 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-1">
            <FiShield className="w-5 h-5 text-pink-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Special", "ልዩ")}</span>
          </div>
          <p className="text-2xl font-bold text-pink-600">{stats.specialCases}</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className={`rounded-xl p-4 mb-6 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex-1 min-w-[200px] relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder={L("Search users...", "ተጠቃሚዎችን ፈልግ...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>
          <div className="flex gap-2">
            {[
              { key: "", label: L("All", "ሁሉም"), icon: FiUsers },
              { key: "Student", label: L("Students", "ተማሪዎች"), icon: MdSchool },
              { key: "CafeStaff", label: L("Staff", "ሰራተኞች"), icon: FiCoffee },
              { key: "Admin", label: L("Admins", "አስተዳዳሪዎች"), icon: FiShield }
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setFilterRole(key)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  filterRole === key
                    ? 'bg-blue-500 text-white'
                    : isDark ? 'bg-slate-700 text-slate-300 hover:bg-slate-600' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
          <div className="w-full flex flex-wrap gap-2 items-center">
            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              className={`text-sm rounded-lg border px-3 py-2 min-w-[160px] ${isDark ? "bg-slate-700 border-slate-600 text-slate-100" : "bg-white border-slate-200"}`}
            >
              <option value="">{L("All departments", "ሁሉም ዲፓርትመንቶች")}</option>
              {metaDepartments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className={`text-sm rounded-lg border px-3 py-2 min-w-[140px] ${isDark ? "bg-slate-700 border-slate-600 text-slate-100" : "bg-white border-slate-200"}`}
            >
              <option value="">{L("All years", "ሁሉም ዓመቶች")}</option>
              {metaYears.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            {(filterDepartment || filterYear) && (
              <button
                type="button"
                onClick={() => { setFilterDepartment(""); setFilterYear(""); }}
                className="text-xs text-blue-600 dark:text-blue-300 underline"
              >
                {L("Clear department/year", "ዲፓርትመንት/ዓመት አጽዳ")}
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              className={`p-2 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}
            >
              {viewMode === 'grid' ? '☰' : '⊞'}
            </button>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium"
            >
              <FiPlus className="w-4 h-4" />
              {L("Add User", "ተጠቃሚ ጨምር")}
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {selectedUserIds.length > 0 && (
          <div className="flex items-center justify-end gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleBulkDeactivate}
              className="btn-primary text-xs bg-amber-600 hover:bg-amber-700"
            >
              {L(`Deactivate selected (${selectedUserIds.length})`, `ምርጫ ዝጋ (${selectedUserIds.length})`)}
            </button>
            <button
              onClick={() => handleDeleteUsers(selectedUserIds)}
              className={`btn-primary text-xs bg-red-600 hover:bg-red-700`}
            >
              {L(`Delete Selected (${selectedUserIds.length})`, `ምርጫ የተደረጉ ሰርዝ (${selectedUserIds.length})`)}
            </button>
          </div>
        )}

        {showForm && (
          <form onSubmit={handleAdd} className="glass-panel rounded-2xl p-4 space-y-3">
            <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
              {L("Add User", "ተጠቃሚ ጨምር")}
            </h3>
            <div className="grid md:grid-cols-2 gap-3">
              <div className="space-y-1 text-xs">
                <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Full name *", "ሙሉ ስም *")}</label>
                <input
                  className="input"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="John Doe"
                  required
                />
              </div>
              <div className="space-y-1 text-xs">
                <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Email *", "ኢሜይል *")}</label>
                <input
                  className="input"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="user@bdu.edu"
                  required
                />
              </div>
              <div className="space-y-1 text-xs">
                <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Password *", "የይለፍ ቃል *")}</label>
                <input
                  className="input"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="StrongPassword@1"
                  required
                />
                <p
                  className={`text-[10px] mt-1 ${
                    passwordCheck.valid ? "text-emerald-400" : "text-yellow-300"
                  }`}
                >
                  {passwordCheck.feedback}
                </p>
              </div>
              <div className="space-y-1 text-xs">
                <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Role *", "ሚና *")}</label>
                <select
                  className="input"
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  required
                >
                  <option value="Student">{L("Student", "ተማሪ")}</option>
                  <option value="CafeStaff">{L("Cafe Staff", "የካፌ ሰራተኛ")}</option>
                  <option value="Admin">{L("Admin", "አስተዳዳሪ")}</option>
                </select>
              </div>
              {form.role === "Student" && (
                <div className="space-y-1 text-xs">
                  <label className={`flex items-center gap-2 ${isDark ? "text-slate-100" : "text-slate-700"}`}>
                    <input
                      type="checkbox"
                      name="isCafeStudent"
                      checked={form.isCafeStudent}
                      onChange={handleChange}
                    />
                    {L("Cafe Student", "የካፌ ተማሪ")}
                  </label>
                </div>
              )}
            </div>
            <button type="submit" className="btn-primary w-full text-xs">
              {L("Create User", "ተጠቃሚ ፍጠር")}
            </button>
          </form>
        )}

        <div>
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Users", "ተጠቃሚዎች")} ({filteredUsers.length})
          </h3>
          {loading ? (
            <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>{L("Loading...", "በመጫን ላይ...")}</p>
          ) : (
            <SimpleTable
              columns={[
                {
                  key: "select",
                  label: (
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={(e) => toggleSelectAll(e.target.checked)}
                      aria-label="Select all users"
                    />
                  ),
                  formatter: (val, row) => (
                    <input
                      type="checkbox"
                      checked={selectedSet.has(row._id || row.id)}
                      onChange={(e) => toggleRowSelected(row._id || row.id, e.target.checked)}
                      aria-label="Select user"
                    />
                  ),
                },
                { key: "name", label: L("Name", "ስም") },
                { key: "email", label: L("Email", "ኢሜይል") },
                {
                  key: "department",
                  label: L("Department", "ዲፓርትመንት"),
                  formatter: (v) => v || "—",
                },
                {
                  key: "year",
                  label: L("Year", "ዓመት"),
                  formatter: (v) => v || "—",
                },
                { key: "role", label: L("Role", "ሚና") },
                {
                  key: "defaultLoginPassword",
                  label: L("Default Password", "ነባሪ የይለፍ ቃል"),
                  formatter: (val, row) => {
                    if (row?.role !== "Student") return "-";
                    if (row?.mustChangePassword && val) return val;
                    return L("Changed", "ተቀይሯል");
                  },
                },
                {
                  key: "userType",
                  label: L("User Type", "የተጠቃሚ አይነት"),
                  formatter: (val, row) => {
                    const label = getUserTypeLabel(row);
                    const isSpecial = row?.isSpecialCase && row?.isCafeStudent;
                    const isCafe = row?.isCafeStudent && !isSpecial;
                    const isNonCafe = !row?.isCafeStudent;

                    const badgeClass = isSpecial
                      ? isDark
                        ? "bg-purple-500/20 text-purple-300"
                        : "bg-purple-100 text-purple-700"
                      : isCafe
                        ? isDark
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-emerald-100 text-emerald-700"
                        : isDark
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-amber-100 text-amber-700";

                    return (
                      <span className={`px-2 py-1 rounded-full text-[10px] font-semibold ${badgeClass}`}>
                        {label}
                      </span>
                    );
                  },
                },
                {
                  key: "status",
                  label: L("Status", "ሁኔታ"),
                  formatter: (val, row) => {
                    const status = val || row.status || "active";
                    return (
                      <span className={`px-2 py-1 rounded-full text-[10px] font-semibold ${
                        status === "active"
                          ? (isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-700")
                          : (isDark ? "bg-red-500/20 text-red-300" : "bg-red-100 text-red-700")
                      }`}>
                        {status === "active" ? L("Active", "ንቁ") : L("Inactive", "ዝግ")}
                      </span>
                    );
                  }
                },
                {
                  key: "actions",
                  label: L("Actions", "ተግባሮች"),
                  formatter: (val, row) => {
                    const isActive = row.status === "active" || !row.status;
                    return (
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => handleToggleStatus(row._id || row.id, isActive ? "active" : "inactive")}
                          className={`text-[10px] px-2 py-1 rounded transition w-fit ${
                            isActive
                              ? (isDark ? "bg-red-500/20 text-red-300 hover:bg-red-500/30" : "bg-red-100 text-red-700 hover:bg-red-200")
                              : (isDark ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30" : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200")
                          }`}
                        >
                          {isActive ? L("Deactivate", "አቁም") : L("Activate", "አንቃ")}
                        </button>
                        <button
                          onClick={() => handleDeleteUsers([row._id || row.id])}
                          className={`text-[10px] px-2 py-1 rounded transition w-fit ${
                            isDark ? "bg-red-500/20 text-red-300 hover:bg-red-500/30" : "bg-red-100 text-red-700 hover:bg-red-200"
                          }`}
                        >
                          {L("Delete", "ሰርዝ")}
                        </button>
                      </div>
                    );
                  }
                },
              ]}
              data={filteredUsers}
            />
          )}
        </div>
      </div>
    </Layout>
  );
};
