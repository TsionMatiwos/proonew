import React, { useState, useEffect } from "react";
import { Layout } from "../../components/Layout.jsx";
import { SimpleTable } from "../../components/Table.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { checkPasswordStrong } from "../../utils/passwordStrength.js";

const parseCsvLine = (line) => {
  const values = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      i += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      values.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  values.push(current.trim());
  return values;
};

const normalizeHeader = (header) => header.trim().toLowerCase().replace(/\s+/g, "");

const mapCsvToStudents = (csvText) => {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error("CSV must include a header row and at least one data row.");
  }

  const headers = parseCsvLine(lines[0]).map(normalizeHeader);
  const headerMap = {
    name: ["name", "fullname", "studentname"],
    email: ["email", "emailaddress"],
    studentId: ["studentid", "idnumber", "studentnumber"],
    registrarId: ["registrarid", "registrationid"],
    department: ["department", "dept"],
    year: ["year", "academicyear", "studyyear"],
    program: ["program", "programme"],
    status: ["status"],
  };

  const findHeaderIndex = (possibleKeys) =>
    headers.findIndex((header) => possibleKeys.includes(header));

  const indexes = {
    name: findHeaderIndex(headerMap.name),
    email: findHeaderIndex(headerMap.email),
    studentId: findHeaderIndex(headerMap.studentId),
    registrarId: findHeaderIndex(headerMap.registrarId),
    department: findHeaderIndex(headerMap.department),
    year: findHeaderIndex(headerMap.year),
    program: findHeaderIndex(headerMap.program),
    status: findHeaderIndex(headerMap.status),
  };

  if (indexes.name === -1 || indexes.email === -1) {
    throw new Error("CSV header must include at least name and email columns.");
  }

  const students = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const row = {
      name: cols[indexes.name] || "",
      email: cols[indexes.email] || "",
      studentId: indexes.studentId === -1 ? "" : cols[indexes.studentId] || "",
      registrarId: indexes.registrarId === -1 ? "" : cols[indexes.registrarId] || "",
      department: indexes.department === -1 ? "" : cols[indexes.department] || "",
      year: indexes.year === -1 ? "" : cols[indexes.year] || "",
      program: indexes.program === -1 ? "" : cols[indexes.program] || "",
      status: indexes.status === -1 ? "" : cols[indexes.status] || "",
    };

    if (!row.name.trim() || !row.email.trim()) {
      continue;
    }

    students.push({
      ...row,
      name: row.name.trim(),
      email: row.email.trim(),
      studentId: row.studentId.trim() || undefined,
      registrarId: row.registrarId.trim() || undefined,
      department: row.department.trim() || undefined,
      year: row.year.trim() || undefined,
      program: row.program.trim() || undefined,
      status: row.status.trim() || undefined,
    });
  }

  if (students.length === 0) {
    throw new Error("No valid rows found in CSV.");
  }

  return students;
};

export const AdminStudents = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: "",
    email: "",
    registrarId: "",
    password: "",
  });
  const [importText, setImportText] = useState("");
  const [importing, setImporting] = useState(false);
  const [passwordCheck, setPasswordCheck] = useState(() => checkPasswordStrong(form.password));

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    setPasswordCheck(checkPasswordStrong(form.password));
  }, [form.password]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/students");
      setStudents(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email) {
      alert("Error: Name and email are required.");
      return;
    }
    if (form.password && !passwordCheck.valid) {
      alert(`Error: ${passwordCheck.feedback}`);
      return;
    }
    try {
      const payload = {
        name: form.name,
        email: form.email,
        password: form.password || "Password@123", // simple default
        isCafeStudent: true, // Admin only registers cafe students
        registrarId: form.registrarId || undefined,
      };
      await API.post("/admin/students", payload);
      setForm({ name: "", email: "", registrarId: "", password: "" });
      alert("Student created successfully.");
      fetchStudents(); // Refresh list
    } catch (err) {
      alert(getErrorMessage(err, "Failed to create student."));
    }
  };

  const handleToggleStatus = async (studentId, currentStatus) => {
    try {
      const newStatus = currentStatus === "active" ? "inactive" : "active";
      await API.patch(`/admin/students/${studentId}/status`, { status: newStatus });
      alert(`Student is now ${newStatus === "active" ? "Active" : "Inactive"}.`);
      fetchStudents(); // Refresh list
    } catch (err) {
      alert(getErrorMessage(err, "Failed to update status."));
    }
  };

  const handleImportRegistrar = async () => {
    if (!importText.trim()) {
      alert(L("Paste registrar JSON first.", "መጀመሪያ የሬጅስትራር JSON ይለጥፉ።"));
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(importText);
    } catch (err) {
      alert(L("Invalid JSON format.", "የJSON ቅርጸት ትክክል አይደለም።"));
      return;
    }

    const studentsPayload = Array.isArray(parsed) ? parsed : parsed.students;
    if (!Array.isArray(studentsPayload) || studentsPayload.length === 0) {
      alert(L("JSON must be an array or { students: [] }.", "JSON አረድ ወይም { students: [] } መሆን አለበት።"));
      return;
    }

    try {
      setImporting(true);
      const res = await API.post("/admin/students/import-registrar", {
        students: studentsPayload,
      });
      const result = res.data || {};
      alert(
        L(
          `Import completed.\nCreated: ${result.created || 0}\nUpdated: ${result.updated || 0}\nSkipped: ${result.skipped || 0}`,
          `ማስመጣት ተጠናቋል።\nተፈጥሯል: ${result.created || 0}\nተዘምኗል: ${result.updated || 0}\nተዘልሏል: ${result.skipped || 0}`
        )
      );
      fetchStudents();
    } catch (err) {
      alert(getErrorMessage(err, "Failed to import registrar students."));
    } finally {
      setImporting(false);
    }
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const studentsFromCsv = mapCsvToStudents(text);
      setImportText(JSON.stringify(studentsFromCsv, null, 2));
      alert(L(`CSV parsed successfully. ${studentsFromCsv.length} rows ready to import.`, `CSV በተሳካ ሁኔታ ተነቧል። ${studentsFromCsv.length} ረድፎች ለማስመጣት ዝግጁ ናቸው።`));
    } catch (err) {
      alert(getErrorMessage(err, "Failed to parse CSV file."));
    } finally {
      e.target.value = "";
    }
  };

  return (
    <Layout title={L("Admin • Student Management", "አስተዳዳሪ • የተማሪ አስተዳደር")}>
      <div className="grid lg:grid-cols-2 gap-4">
        <form onSubmit={handleAdd} className="glass-panel rounded-2xl p-4 space-y-3">
          <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>{L("Register Student", "ተማሪ መመዝገብ")}</h3>
          <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L("Admins create regular cafe students here. Connect to", "አስተዳዳሪዎች መደበኛ የካፌ ተማሪዎችን እዚህ ይመዝግባሉ። ከ")} <span className={isDark ? "text-slate-50" : "text-slate-700"}>POST /api/auth/register</span> {L("when backend is ready.", "ጋር ያገናኙ።")}
          </p>
          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Full name", "ሙሉ ስም")}</label>
            <input
              className="input"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="John Doe"
            />
          </div>
          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Email", "ኢሜይል")}</label>
            <input
              className="input"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="student@bdu.edu"
            />
          </div>
          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Password (optional)", "የይለፍ ቃል (አማራጭ)")}</label>
            <input
              className="input"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="StrongPassword@1 (uses default if empty)"
            />
            <p className={`text-[10px] mt-1 ${passwordCheck.valid || !form.password ? "text-emerald-400" : "text-yellow-300"}`}>
              {form.password ? passwordCheck.feedback : L("Leave blank to use default Password@123.", "ባዶ በመተው ነባሪ Password@123 ይጠቀማል።")}
            </p>
          </div>
          <p className={`text-xs italic ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L("Note: Admins register only cafe students. Special/non-cafe cases are handled by cafe staff.", "ማስታወሻ፡ አስተዳዳሪዎች የካፌ ተማሪዎችን ብቻ ይመዝግባሉ። ልዩ/ያልካፌ ጉዳዮች በካፌ ሰራተኞች ይታያሉ።")}
          </p>
          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Registrar ID (optional)", "የሬጅስትራር መለያ (አማራጭ)")}</label>
            <input
              className="input"
              name="registrarId"
              value={form.registrarId}
              onChange={handleChange}
              placeholder="Registrar file ID"
            />
          </div>
          <button type="submit" className="btn-primary w-full text-xs">
            {L("Add Student", "ተማሪ ጨምር")}
          </button>
          <p className={`text-[11px] ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L("Planned backend endpoints: student registration, special-case registration, non-cafe usage tracking.", "የታቀዱ የባክኤንድ መጨረሻዎች፡ የተማሪ ምዝገባ፣ ልዩ-ጉዳይ ምዝገባ፣ ያልካፌ አጠቃቀም ክትትል።")}
          </p>
        </form>

        <div>
          <div className="glass-panel rounded-2xl p-4 mb-4 space-y-2">
            <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
              {L("Import from Registrar (Admin only)", "ከሬጅስትራር ማስመጣት (ለአስተዳዳሪ ብቻ)")}
            </h3>
            <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>
              {L("Bulk import all students with academic fields. Imported students are cafe users by default.", "ሁሉንም ተማሪዎች ከአካዳሚክ መረጃዎች ጋር በአንድ ጊዜ ያስመጡ። የመጡ ተማሪዎች በነባሪ የካፌ ተጠቃሚዎች ናቸው።")}
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvUpload}
              className="input text-xs"
            />
            <p className={`text-[11px] ${isDark ? "text-slate-300" : "text-slate-600"}`}>
              {L("Upload CSV (headers: name, email, studentId, registrarId, department, year, program, status) or paste JSON below.", "CSV ይጫኑ (ራስጌዎች: name, email, studentId, registrarId, department, year, program, status) ወይም ከታች JSON ይለጥፉ።")}
            </p>
            <textarea
              className="input min-h-32 text-xs"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={`[\n  {\n    "name": "Student Name",\n    "email": "student@bdu.edu",\n    "studentId": "BDU001",\n    "registrarId": "REG-001",\n    "department": "Computer Science",\n    "year": "3rd Year",\n    "program": "BSc"\n  }\n]`}
            />
            <button
              type="button"
              onClick={handleImportRegistrar}
              disabled={importing}
              className="btn-primary w-full text-xs disabled:opacity-70"
            >
              {importing ? L("Importing...", "በማስመጣት ላይ...") : L("Import Registrar Students", "የሬጅስትራር ተማሪዎችን አስመጣ")}
            </button>
          </div>

          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-slate-50" : "text-slate-900"}`}>
            {L("Students", "ተማሪዎች")} ({students.length})
          </h3>
          {loading ? (
            <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>{L("Loading...", "በመጫን ላይ...")}</p>
          ) : (
            <SimpleTable
              columns={[
                { key: "name", label: "Name" },
                { key: "email", label: "Email" },
                { key: "isCafeStudent", label: "Cafe?", formatter: (val) => val ? "Yes" : "No" },
                { 
                  key: "status", 
                  label: "Status",
                  formatter: (val, row) => {
                    const isActive = val ? val === "active" : row.isActive !== false;
                    const status = isActive ? "Active" : "Inactive";
                    return (
                      <span className={`px-2 py-1 rounded-full text-[10px] font-semibold ${
                        isActive 
                          ? (isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-700")
                          : (isDark ? "bg-red-500/20 text-red-300" : "bg-red-100 text-red-700")
                      }`}>
                        {status}
                      </span>
                    );
                  }
                },
                {
                  key: "actions",
                  label: "Actions",
                  formatter: (val, row) => {
                    const isActive = row.status === "active" || row.isActive !== false;
                    return (
                      <button
                        onClick={() => handleToggleStatus(row._id || row.id, isActive ? "active" : "inactive")}
                        className={`text-[10px] px-2 py-1 rounded transition ${
                          isActive
                            ? (isDark ? "bg-red-500/20 text-red-300 hover:bg-red-500/30" : "bg-red-100 text-red-700 hover:bg-red-200")
                            : (isDark ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30" : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200")
                        }`}
                      >
                        {isActive ? "Deactivate" : "Activate"}
                      </button>
                    );
                  }
                },
              ]}
              data={students}
            />
          )}
        </div>
      </div>
    </Layout>
  );
};

