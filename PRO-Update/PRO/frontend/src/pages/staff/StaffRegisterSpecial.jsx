import React, { useState, useEffect } from "react";
import { Layout } from "../../components/Layout.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { checkPasswordStrong } from "../../utils/passwordStrength.js";
import { useLanguage } from "../../context/LanguageContext.jsx";

const BDU_STUDENT_ID_RE = /^BDU\d+$/i;
const CBE_ACCOUNT_RE = /^\d{13}$/;

export const StaffRegisterSpecial = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [specialCafeStudents, setSpecialCafeStudents] = useState([]);
  const [nonCafeStudents, setNonCafeStudents] = useState([]);
  const [form, setForm] = useState({
    name: "",
    firstNameAmharic: "",
    lastNameAmharic: "",
    studentId: "",
    email: "",
    password: "",
    department: "",
    year: "",
    accountNumber: "",
    caseType: "non-cafe",
    specialCaseReason: "",
  });
  const [passwordCheck, setPasswordCheck] = useState(() => checkPasswordStrong(form.password));
  const [studentIdError, setStudentIdError] = useState("");
  const [accountError, setAccountError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (name === "caseType" && value === "special-cafe") setAccountError("");
    if (name === "password") {
      setPasswordCheck(checkPasswordStrong(value));
    }
    if (name === "studentId") {
      if (!value.trim()) setStudentIdError("");
      else if (!BDU_STUDENT_ID_RE.test(value.trim())) {
        setStudentIdError(
          L(
            "Student ID must start with BDU followed by digits (e.g. BDU1508945).",
            "የተማሪ መለያ ከ BDU ጀምሮ ቁጥሮች መከተል አለባቸው (ለምሳሌ BDU1508945)።"
          )
        );
      } else setStudentIdError("");
    }
    if (name === "accountNumber" && form.caseType === "non-cafe") {
      const digits = value.replace(/\D/g, "");
      if (!digits) setAccountError("");
      else if (digits.length !== 13) {
        setAccountError(
          L(
            "CBE account number must be exactly 13 digits.",
            "የሲቢኢ መለያ ቁጥር ክብር በ13 አሃዝ ቁጥር ብቻ መሆን አለበት።"
          )
        );
      } else setAccountError("");
    }
  };

  const validateForm = () => {
    let ok = true;
    if (!form.studentId.trim() || !BDU_STUDENT_ID_RE.test(form.studentId.trim())) {
      setStudentIdError(
        L(
          "Student ID must start with BDU followed by digits (e.g. BDU1508945).",
          "የተማሪ መለያ ከ BDU ጀምሮ ቁጥሮች መከተል አለባቸው (ለምሳሌ BDU1508945)።"
        )
      );
      ok = false;
    }
    if (form.caseType === "non-cafe") {
      const acct = form.accountNumber.replace(/\D/g, "");
      if (!CBE_ACCOUNT_RE.test(acct)) {
        setAccountError(
          L(
            "Non-cafe students must use a Commercial Bank of Ethiopia (CBE) account number of exactly 13 digits.",
            "ያልካፌ ተማሪዎች ንግድ ባንክ ኢትዮጵያ (CBE) በ13 አሃዝ የሚሰራ የመለያ ቁጥር ብቻ መጠቀም አለባቸው።"
          )
        );
        ok = false;
      }
    } else setAccountError("");
    return ok;
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      alert(L("Error: Name, email, and password are required.", "ስህተት: ስም፣ ኢሜይል እና የይለፍ ቃል ያስፈልጋሉ።"));
      return;
    }
    if (!validateForm()) return;
    if (!passwordCheck.valid) {
      alert(`Error: ${passwordCheck.feedback}`);
      return;
    }

    const payload = {
      ...form,
      studentId: form.studentId.trim(),
      accountNumber:
        form.caseType === "non-cafe" ? form.accountNumber.replace(/\D/g, "") : "",
    };

    try {
      await API.post("/staff/register-special-case", payload);
      setForm({
        name: "",
        firstNameAmharic: "",
        lastNameAmharic: "",
        studentId: "",
        email: "",
        password: "",
        department: "",
        year: "",
        accountNumber: "",
        caseType: "non-cafe",
        specialCaseReason: "",
      });
      setStudentIdError("");
      setAccountError("");
      alert(L("Success: Special-case student registered successfully.", "ተሳክቷል: ልዩ ጉዳይ ተማሪ በትክክል ተመዝግቧል።"));

      await loadRegisteredLists();
    } catch (err) {
      alert(getErrorMessage(err, L("Error: Failed to register special-case student.", "ስህተት: ልዩ ጉዳይ ተማሪ ማስመዝገብ አልተሳካም።")));
    }
  };

  const loadRegisteredLists = async () => {
    try {
      const res = await API.get("/staff/registered-special-users");
      setSpecialCafeStudents(res.data.specialCafe || []);
      setNonCafeStudents(res.data.nonCafe || []);
    } catch (err) {
      setSpecialCafeStudents([]);
      setNonCafeStudents([]);
    }
  };

  useEffect(() => {
    loadRegisteredLists();
  }, []);

  const downloadNonCafeCsv = () => {
    const headers = ["name", "studentId", "email", "accountNumber", "department", "year"];
    const escape = (v) => {
      const s = String(v ?? "");
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const rows = nonCafeStudents.map((s) => headers.map((h) => escape(s[h])).join(","));
    const csv = [headers.join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `registered-non-cafe-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sendNonCafeListEmail = () => {
    const lines = nonCafeStudents.map(
      (s) =>
        `${s.name} | ${s.studentId} | ${s.email} | ${s.accountNumber || "-"} | ${s.department || "-"} | ${s.year || "-"}`
    );
    const body = encodeURIComponent(
      [L("Registered Non-Cafe Users", "የተመዘገቡ ያልካፌ ተጠቃሚዎች"), "", ...lines].join("\n")
    );
    const subject = encodeURIComponent(L("Non-cafe registrations export", "የያልካፌ ምዝገባዎች ላክ"));
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  return (
    <Layout title={L("Cafe Staff • Register Special Case Student", "የካፌ ሰራተኛ • ልዩ ጉዳይ ተማሪ መመዝገብ")}>
      <div className="grid lg:grid-cols-2 gap-4">
        <form onSubmit={handleAdd} className="glass-panel rounded-2xl p-4 space-y-3">
          <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Register Special-Case Student", "ልዩ ጉዳይ ተማሪ መመዝገብ")}
          </h3>
          <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L("Cafe staff can register students who are not regular cafe users (special cases / non-cafe students).", "የካፌ ሰራተኛ መደበኛ የካፌ ተጠቃሚ ያልሆኑ ተማሪዎችን ማስመዝገብ ይችላል።")}
          </p>

          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("User Category", "የተጠቃሚ ምድብ")}</label>
            <select className="input" name="caseType" value={form.caseType} onChange={handleChange}>
              <option value="non-cafe">{L("Non-Cafe", "ያልሆነ ካፌ")}</option>
              <option value="special-cafe">{L("Special Cafe", "ልዩ ካፌ")}</option>
            </select>
          </div>

          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Full name (English) *", "ሙሉ ስም (እንግሊዝኛ) *")}</label>
            <input className="input" name="name" value={form.name} onChange={handleChange} placeholder="John Doe" required />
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
              placeholder="BDU1508945"
              required
            />
            {studentIdError && <p className="text-red-500 text-[10px] mt-0.5">{studentIdError}</p>}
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
              <select className="input" name="year" value={form.year} onChange={handleChange}>
                <option value="">{L("Select year", "ዓመት ምረጥ")}</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="5th Year">5th Year</option>
                <option value="Graduate">Graduate</option>
              </select>
            </div>
          </div>

          {form.caseType === "non-cafe" && (
            <div className="space-y-1 text-xs">
              <label className={isDark ? "text-white font-medium" : "text-slate-700"}>
                {L("CBE account number (13 digits) *", "የሲቢኢ መለያ ቁጥር (13 አሃዞች) *")}
              </label>
              <input
                className="input"
                name="accountNumber"
                inputMode="numeric"
                maxLength={32}
                value={form.accountNumber}
                onChange={handleChange}
                placeholder={L("Exactly 13 digits", "አሃዞቹ 13 ብቻ")}
                required
              />
              {accountError && <p className="text-red-500 text-[10px] mt-0.5">{accountError}</p>}
            </div>
          )}

          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-white font-medium" : "text-slate-700"}>
              {L("Reason (optional)", "ምክንያት (አማራጭ)")}
            </label>
            <input
              className="input"
              name="specialCaseReason"
              value={form.specialCaseReason}
              onChange={handleChange}
              placeholder={L("e.g. Financial assistance / transfer", "ለምሳሌ: ድጋፍ / ዝውውር")}
            />
          </div>

          <button type="submit" className="btn-primary w-full text-xs">
            {L("Register Special-Case Student", "ልዩ ጉዳይ ተማሪ መመዝገብ")}
          </button>
          <p className={`text-[11px] ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L(
              "This student will be marked as special-case. Pick Non-Cafe or Special Cafe above.",
              "ይህ ተማሪ እንደ ልዩ ጉዳይ ይመዘገባል። በላይ ያሉትን Non-Cafe ወይም Special Cafe ይምረጡ።"
            )}
          </p>
        </form>

        <div>
          <div className="space-y-4">
            <div>
              <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
                {L("Registered Special Cafe Users", "የተመዘገቡ ልዩ ካፌ ተጠቃሚዎች")}
              </h3>
              <SimpleTable
                columns={[
                  { key: "name", label: L("Name", "ስም") },
                  { key: "studentId", label: L("Student ID", "የተማሪ ID") },
                  { key: "email", label: L("Email", "ኢሜይል") },
                  { key: "department", label: L("Department", "ዲፓርትመንት") },
                  { key: "year", label: L("Year", "ዓመት") },
                  {
                    key: "specialCaseReason",
                    label: L("Reason", "ምክንያት"),
                    formatter: (_v, row) => row.specialCaseReason || "—",
                  },
                ]}
                data={specialCafeStudents}
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
                  {L("Registered Non-Cafe Users", "የተመዘገቡ ያልሆነ ካፌ ተጠቃሚዎች")}
                </h3>
                <div className="flex gap-2">
                  <button type="button" onClick={downloadNonCafeCsv} className="btn-primary text-[10px] py-1 px-2">
                    {L("Download CSV", "CSV አውርድ")}
                  </button>
                  <button
                    type="button"
                    onClick={sendNonCafeListEmail}
                    className="btn-primary text-[10px] py-1 px-2 bg-slate-700 hover:bg-slate-600"
                  >
                    {L("Send (email)", "ስካ (ኢሜይል)")}
                  </button>
                </div>
              </div>
              <SimpleTable
                columns={[
                  { key: "name", label: L("Name", "ስም") },
                  { key: "studentId", label: L("Student ID", "የተማሪ ID") },
                  { key: "email", label: L("Email", "ኢሜይል") },
                  { key: "accountNumber", label: L("Account Number", "የመለያ ቁጥር") },
                  { key: "department", label: L("Department", "ዲፓርትመንት") },
                  { key: "year", label: L("Year", "ዓመት") },
                ]}
                data={nonCafeStudents}
              />
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};
