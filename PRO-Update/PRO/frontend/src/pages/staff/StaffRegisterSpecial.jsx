import React, { useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { checkPasswordStrong } from "../../utils/passwordStrength.js";
import { useLanguage } from "../../context/LanguageContext.jsx";

export const StaffRegisterSpecial = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState({
    name: "",
    firstNameAmharic: "",
    lastNameAmharic: "",
    studentId: "",
    email: "",
    password: "",
    department: "",
    year: "",
    registrarId: "",
  });
  const [passwordCheck, setPasswordCheck] = useState(() => checkPasswordStrong(form.password));

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (e.target.name === "password") {
      setPasswordCheck(checkPasswordStrong(e.target.value));
    }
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
      const res = await API.post("/staff/register-special-case", form);
      setStudents((prev) => [...prev, res.data]);
      setForm({
        name: "",
        firstNameAmharic: "",
        lastNameAmharic: "",
        studentId: "",
        email: "",
        password: "",
        department: "",
        year: "",
        registrarId: "",
      });
      alert(L("Success: Special-case student registered successfully.", "ተሳክቷል: ልዩ ጉዳይ ተማሪ በትክክል ተመዝግቧል።"));
    } catch (err) {
      alert(getErrorMessage(err, L("Error: Failed to register special-case student.", "ስህተት: ልዩ ጉዳይ ተማሪ ማስመዝገብ አልተሳካም።")));
    }
  };

  return (
    <Layout title={L("Cafe Staff • Register Special Case Student", "የካፌ ሰራተኛ • ልዩ ጉዳይ ተማሪ መመዝገብ")}>
      <div className="grid lg:grid-cols-2 gap-4">
        <form onSubmit={handleAdd} className="glass-panel rounded-2xl p-4 space-y-3">
          <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>{L("Register Non-Cafe / Special-Case Student", "ያልሆነ ካፌ / ልዩ ጉዳይ ተማሪ መመዝገብ")}</h3>
          <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L("Cafe staff can register students who are not regular cafe users (special cases / non-cafe students).", "የካፌ ሰራተኛ መደበኛ የካፌ ተጠቃሚ ያልሆኑ ተማሪዎችን ማስመዝገብ ይችላል።")}
          </p>

          <div className="space-y-1 text-xs">
              <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Full name (English) *", "ሙሉ ስም (እንግሊዝኛ) *")}</label>
            <input
              className="input"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="John Doe"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1 text-xs">
              <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("First name (Amharic)", "መጀመሪያ ስም (አማርኛ)")}</label>
              <input
                className="input"
                name="firstNameAmharic"
                value={form.firstNameAmharic}
                onChange={handleChange}
                placeholder={L("e.g. Yohannes", "ዮሐንስ")}
              />
            </div>
            <div className="space-y-1 text-xs">
              <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Last name (Amharic)", "የአባት ስም (አማርኛ)")}</label>
              <input
                className="input"
                name="lastNameAmharic"
                value={form.lastNameAmharic}
                onChange={handleChange}
                placeholder={L("e.g. Abebe", "አበበ")}
              />
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-white font-medium" : "text-slate-700"}>{L("Student ID *", "የተማሪ ID *")}</label>
            <input
              className="input"
              name="studentId"
              value={form.studentId}
              onChange={handleChange}
              placeholder="e.g. BDU/1234/15"
              required
            />
          </div>

          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-white font-medium" : "text-slate-700"}>{L("Email *", "ኢሜይል *")}</label>
            <input
              className="input"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="student@bdu.edu"
              required
            />
          </div>

          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-white font-medium" : "text-slate-700"}>{L("Password *", "የይለፍ ቃል *")}</label>
            <input
              className="input"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Password@123"
              required
            />
            <p className={`text-[10px] mt-1 ${passwordCheck.valid ? "text-emerald-400" : "text-yellow-300"}`}>
              {passwordCheck.feedback}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1 text-xs">
              <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Department", "ዲፓርትመንት")}</label>
              <input
                className="input"
                name="department"
                value={form.department}
                onChange={handleChange}
                placeholder="e.g. Computer Science"
              />
            </div>
            <div className="space-y-1 text-xs">
              <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Year", "ዓመት")}</label>
              <select
                className="input"
                name="year"
                value={form.year}
                onChange={handleChange}
              >
                <option value="">{L("Select year", "ዓመት ምረጥ")}</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="5th Year">5th Year</option>
              </select>
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-white font-medium" : "text-slate-700"}>{L("Registrar ID (optional)", "የመመዝገቢያ ID (አማራጭ)")}</label>
            <input
              className="input"
              name="registrarId"
              value={form.registrarId}
              onChange={handleChange}
              placeholder="Registrar file ID"
            />
          </div>

          <button type="submit" className="btn-primary w-full text-xs">
            {L("Register Special-Case Student", "ልዩ ጉዳይ ተማሪ መመዝገብ")}
          </button>
          <p className={`text-[11px] ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L("This student will be marked as non-cafe/special-case and will not use normal cafe access rules.", "ይህ ተማሪ እንደ ልዩ ጉዳይ ይመዘገባል እና መደበኛ የካፌ መግቢያ ህጎችን አይጠቀምም።")}
          </p>
        </form>

        <div>
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Registered Special-Case Students", "የተመዘገቡ ልዩ ጉዳይ ተማሪዎች")}
          </h3>
          <SimpleTable
            columns={[
              { key: "name", label: L("Name", "ስም") },
              { key: "studentId", label: L("Student ID", "የተማሪ ID") },
              { key: "email", label: L("Email", "ኢሜይል") },
              { key: "department", label: L("Department", "ዲፓርትመንት") },
              { key: "isCafeStudent", label: L("Cafe?", "ካፌ?") },
            ]}
            data={students}
          />
        </div>
      </div>
    </Layout>
  );
};
