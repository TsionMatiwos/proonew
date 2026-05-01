import React, { useState, useEffect } from "react";
import { Layout } from "../../components/Layout.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { checkPasswordStrong } from "../../utils/passwordStrength.js";

export const AdminUsers = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "Student",
    isCafeStudent: true,
  });
  const [showForm, setShowForm] = useState(false);
  const [passwordCheck, setPasswordCheck] = useState(() => checkPasswordStrong(form.password));

  useEffect(() => {
    fetchUsers();
  }, [filterRole]);

  useEffect(() => {
    setPasswordCheck(checkPasswordStrong(form.password));
  }, [form.password]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = filterRole ? { role: filterRole } : {};
      const res = await API.get("/admin/users", { params });
      setUsers(res.data);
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

  const filteredUsers = filterRole ? users.filter(u => u.role === filterRole) : users;

  return (
    <Layout title={L("Admin • User Management", "አስተዳዳሪ • የተጠቃሚ አስተዳደር")}>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setFilterRole("")}
              className={`btn-primary text-xs ${!filterRole ? "opacity-100" : "opacity-50"}`}
            >
              {L("All", "ሁሉም")}
            </button>
            <button
              onClick={() => setFilterRole("Student")}
              className={`btn-primary text-xs ${filterRole === "Student" ? "opacity-100" : "opacity-50"}`}
            >
              {L("Students", "ተማሪዎች")}
            </button>
            <button
              onClick={() => setFilterRole("CafeStaff")}
              className={`btn-primary text-xs ${filterRole === "CafeStaff" ? "opacity-100" : "opacity-50"}`}
            >
              {L("Cafe Staff", "የካፌ ሰራተኞች")}
            </button>
            <button
              onClick={() => setFilterRole("Admin")}
              className={`btn-primary text-xs ${filterRole === "Admin" ? "opacity-100" : "opacity-50"}`}
            >
              {L("Admins", "አስተዳዳሪዎች")}
            </button>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="btn-primary text-xs"
          >
            {showForm ? L("Close Form", "ፎርም ዝጋ") : L("+ Add User", "+ ተጠቃሚ ጨምር")}
          </button>
        </div>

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
                { key: "name", label: L("Name", "ስም") },
                { key: "email", label: L("Email", "ኢሜይል") },
                { key: "role", label: L("Role", "ሚና") },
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
                      <button
                        onClick={() => handleToggleStatus(row._id || row.id, isActive ? "active" : "inactive")}
                        className={`text-[10px] px-2 py-1 rounded transition ${
                          isActive
                            ? (isDark ? "bg-red-500/20 text-red-300 hover:bg-red-500/30" : "bg-red-100 text-red-700 hover:bg-red-200")
                            : (isDark ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30" : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200")
                        }`}
                      >
                        {isActive ? L("Deactivate", "አቁም") : L("Activate", "አንቃ")}
                      </button>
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
