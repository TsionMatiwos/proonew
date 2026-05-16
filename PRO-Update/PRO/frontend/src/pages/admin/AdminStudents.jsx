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
  FiUpload, 
  FiUserCheck, 
  FiUserX, 
  FiEdit2, 
  FiTrash2,
  FiRefreshCw,
  FiDownload,
  FiEye,
  FiMoreVertical
} from "react-icons/fi";
import { MdSchool, MdEmail, MdPerson, MdFingerprint, MdFace } from "react-icons/md";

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

/** Same rule as backend import: sanitized name + @001, @002, … per CSV row (in file order). */
const buildCsvDefaultPassword = (name, sequence) => {
  const base = String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const safeBase = base || "student";
  return `${safeBase}@${String(sequence).padStart(3, "0")}`;
};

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
    password: ["password", "defaultpassword", "defaultpwd", "loginpassword", "temppassword"],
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
    password: findHeaderIndex(headerMap.password),
  };

  if (indexes.name === -1 || indexes.email === -1) {
    throw new Error("CSV header must include at least name and email columns.");
  }

  const students = [];
  let passwordSequence = 1;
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
      password: indexes.password === -1 ? "" : cols[indexes.password] || "",
    };

    if (!row.name.trim() || !row.email.trim()) {
      continue;
    }

    const nameTrim = row.name.trim();
    const csvPassword = row.password.trim();
    const defaultPassword = buildCsvDefaultPassword(nameTrim, passwordSequence);
    passwordSequence += 1;

    students.push({
      ...row,
      name: nameTrim,
      email: row.email.trim(),
      studentId: row.studentId.trim() || undefined,
      registrarId: row.registrarId.trim() || undefined,
      department: row.department.trim() || undefined,
      year: row.year.trim() || undefined,
      program: row.program.trim() || undefined,
      status: row.status.trim() || undefined,
      password: csvPassword || defaultPassword,
    });
  }

  if (students.length === 0) {
    throw new Error("No valid rows found in CSV.");
  }

  return students;
};

const SAMPLE_REGISTRAR_JSON = `[
  {
    "name": "Student Name",
    "email": "student@bdu.edu",
    "studentId": "BDU001",
    "registrarId": "REG-001",
    "department": "Computer Science",
    "year": "3rd Year",
    "program": "BSc",
    "status": "Active",
    "password": "123456"
  }
]`;

/** CSV template: last column is **password** (alias: defaultPassword). Leave cell empty to auto-fill name@001, @002… */
const SAMPLE_CSV_WITH_PASSWORD = `name,email,studentId,registrarId,department,year,program,status,password
Kaleb Desta,kaleb@bdu.edu,BDU001,REG-001,Computer Science,2nd Year,BSc,Active,kalebdesta@001
Meklit Tesema,meklit@bdu.edu,BDU002,REG-002,Information Technology,1st Year,BSc,Active,`;

const CSV_HEADER_LINE =
  "name,email,studentId,registrarId,department,year,program,status,password";

export const AdminStudents = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDepartment, setFilterDepartment] = useState("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [viewMode, setViewMode] = useState("grid"); // 'grid' or 'list'
  const [form, setForm] = useState({
    name: "",
    email: "",
    registrarId: "",
    password: "",
    department: "",
    year: "",
    program: "",
  });
  const [importText, setImportText] = useState("");
  const [importing, setImporting] = useState(false);
  const [passwordCheck, setPasswordCheck] = useState(() => checkPasswordStrong(form.password));
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    withFingerprint: 0,
    withFace: 0
  });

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
      const payload = res?.data;
      const studentsArr = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.students)
          ? payload.students
          : [];
      setStudents(studentsArr);
      
      // Calculate stats
      setStats({
        total: studentsArr.length,
        active: studentsArr.filter(s => s.status === "active").length,
        inactive: studentsArr.filter(s => s.status !== "active").length,
        withFingerprint: studentsArr.filter(s => s.fingerprintRegistered).length,
        withFace: studentsArr.filter(s => s.biometricRegistered).length
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Get unique departments for filter
  const departments = [...new Set(students.map(s => s.department).filter(Boolean))];

  // Filter students
  const filteredStudents = students.filter(student => {
    const matchesSearch = !searchQuery || 
      student.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.studentId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.registrarId?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = filterStatus === "all" || student.status === filterStatus;
    const matchesDept = filterDepartment === "all" || student.department === filterDepartment;
    
    return matchesSearch && matchesStatus && matchesDept;
  });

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
        department: form.department || undefined,
        year: form.year || undefined,
        program: form.program || undefined,
      };
      await API.post("/admin/students", payload);
      setForm({ name: "", email: "", registrarId: "", password: "", department: "", year: "", program: "" });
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

  const normalizedStudents = Array.isArray(students) ? students : [];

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

  const handleInsertSampleCsvAsJson = () => {
    try {
      const rows = mapCsvToStudents(SAMPLE_CSV_WITH_PASSWORD);
      setImportText(JSON.stringify(rows, null, 2));
      alert(
        L(
          "Sample CSV loaded (with password column). Review JSON, then click Import.",
          "ምሳሌ CSV ተጭኗል። JSON ይመልከቱ፣ ከዚያ Import ይጫኑ።"
        )
      );
    } catch (err) {
      alert(getErrorMessage(err, "Failed to parse sample CSV."));
    }
  };

  return (
    <Layout title={L("Student Management", "የተማሪ አስተዳደር")}>
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <div className={`rounded-xl p-4 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-1">
            <MdSchool className="w-5 h-5 text-blue-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Total", "ጠቅላላ")}</span>
          </div>
          <p className="text-2xl font-bold text-blue-600">{stats.total}</p>
        </div>
        <div className={`rounded-xl p-4 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-1">
            <FiUserCheck className="w-5 h-5 text-emerald-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Active", "ንቁ")}</span>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{stats.active}</p>
        </div>
        <div className={`rounded-xl p-4 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-1">
            <FiUserX className="w-5 h-5 text-red-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Inactive", "ዝግ")}</span>
          </div>
          <p className="text-2xl font-bold text-red-600">{stats.inactive}</p>
        </div>
        <div className={`rounded-xl p-4 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-1">
            <MdFingerprint className="w-5 h-5 text-purple-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Fingerprint", "ጣት አሻራ")}</span>
          </div>
          <p className="text-2xl font-bold text-purple-600">{stats.withFingerprint}</p>
        </div>
        <div className={`rounded-xl p-4 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
          <div className="flex items-center gap-2 mb-1">
            <MdFace className="w-5 h-5 text-orange-500" />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{L("Face", "ፊት")}</span>
          </div>
          <p className="text-2xl font-bold text-orange-600">{stats.withFace}</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className={`rounded-xl p-4 mb-6 ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex-1 min-w-[200px] relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder={L("Search students...", "ተማሪዎችን ፈልግ...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
          >
            <option value="all">{L("All Status", "ሁሉም ሁኔታ")}</option>
            <option value="active">{L("Active", "ንቁ")}</option>
            <option value="inactive">{L("Inactive", "ዝግ")}</option>
          </select>
          <select
            value={filterDepartment}
            onChange={(e) => setFilterDepartment(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
          >
            <option value="all">{L("All Departments", "ሁሉም ፋኩልቲዎች")}</option>
            {departments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              className={`p-2 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}
            >
              {viewMode === 'grid' ? '☰' : '⊞'}
            </button>
            <button
              onClick={() => document.getElementById('add-student-form')?.scrollIntoView({ behavior: 'smooth' })}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium"
            >
              <FiPlus className="w-4 h-4" />
              {L("Add Student", "ተማሪ ጨምር")}
            </button>
            <button
              onClick={() => document.getElementById('import-form')?.scrollIntoView({ behavior: 'smooth' })}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-medium"
            >
              <FiUpload className="w-4 h-4" />
              {L("Import", "አስገባ")}
            </button>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <form id="add-student-form" onSubmit={handleAdd} className="glass-panel rounded-2xl p-4 space-y-3">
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
          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Department (optional)", "ዲፓርትመንት (አማራጭ)")}</label>
            <input
              className="input"
              name="department"
              value={form.department}
              onChange={handleChange}
              placeholder="e.g., Computer Science"
            />
          </div>
          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Year (optional)", "ዓመት (አማራጭ)")}</label>
            <select
              className="input"
              name="year"
              value={form.year}
              onChange={handleChange}
            >
              <option value="">{L("Select Year", "ዓመት ይምረጡ")}</option>
              <option value="1st Year">{L("1st Year", "1ኛ ዓመት")}</option>
              <option value="2nd Year">{L("2nd Year", "2ኛ ዓመት")}</option>
              <option value="3rd Year">{L("3rd Year", "3ኛ ዓመት")}</option>
              <option value="4th Year">{L("4th Year", "4ኛ ዓመት")}</option>
              <option value="5th Year">{L("5th Year", "5ኛ ዓመት")}</option>
              <option value="Graduate">{L("Graduate", "ጎልማሳ")}</option>
            </select>
          </div>
          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-100" : "text-slate-700"}>{L("Program (optional)", "ፕሮግራም (አማራጭ)")}</label>
            <input
              className="input"
              name="program"
              value={form.program}
              onChange={handleChange}
              placeholder="e.g., BSc, MSc"
            />
          </div>
          <button type="submit" className="btn-primary w-full text-xs">
            {L("Add Student", "ተማሪ ጨምር")}
          </button>
          <p className={`text-[11px] ${isDark ? "text-slate-200" : "text-slate-600"}`}>
            {L("Planned backend endpoints: student registration, special-case registration, non-cafe usage tracking.", "የታቀዱ የባክኤንድ መጨረሻዎች፡ የተማሪ ምዝገባ፣ ልዩ-ጉዳይ ምዝገባ፣ ያልካፌ አጠቃቀም ክትትል።")}
          </p>
        </form>

        <div id="import-form">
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
            <div
              className={`rounded-lg px-2 py-1.5 text-[10px] font-mono break-all ${isDark ? "bg-slate-800/80 text-slate-200" : "bg-slate-100 text-slate-800"}`}
            >
              <span className={`font-sans text-[10px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                {L("CSV first row (headers) must include ", "የCSV የመጀመሪያ ረድፍ (ራስጌዎች) ይኖራል ")}
              </span>
              {CSV_HEADER_LINE}
            </div>
            <p className={`text-[11px] ${isDark ? "text-slate-300" : "text-slate-600"}`}>
              {L(
                "The last column is password (you may also use a header named defaultPassword). Leave a cell empty to auto-fill sanitizedName@001, @002… for that row.",
                "የመጨራዩ ዓምድ password ነው (defaultPasswordም ይጠቀሙ)። ሴል ባዶ ከሆነ ለዚያ ረድፍ sanitizedName@001፣ @002… በራሱ ይሞላል።"
              )}
            </p>
            <button
              type="button"
              onClick={handleImportRegistrar}
              disabled={importing || !importText.trim()}
              className="btn-primary w-full text-sm font-medium py-3 disabled:opacity-50 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
            >
              {importing ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="animate-spin">⟳</span> {L("Importing...", "በማስመጣት ላይ...")}
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <MdSchool className="w-5 h-5" />
                  {L("Import from Registrar", "ከሬጅስትራር አስመጣ")}
                </span>
              )}
            </button>
            <p className={`text-[10px] text-center ${isDark ? "text-slate-400" : "text-slate-500"}`}>
              {importText.trim() 
                ? L(`${JSON.parse(importText).length || 0} students ready to import`, `${JSON.parse(importText).length || 0} ተማሪዎች ለማስመጣት ዝግጁ ናቸው`)
                : L("Upload CSV to see preview", "CSV ይጫኑ ቅድመ ዕይታ ለማየት")
              }
            </p>
          </div>

          {/* Student List */}
          <div className="flex items-center justify-between mb-3">
            <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
              {L("Students", "ተማሪዎች")} 
              <span className={`text-xs font-normal ml-2 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                ({filteredStudents.length} {L("of", "ከ")} {students.length})
              </span>
            </h3>
            {filteredStudents.length !== students.length && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setFilterStatus("all");
                  setFilterDepartment("all");
                }}
                className="text-xs text-blue-500 hover:text-blue-600"
              >
                {L("Clear filters", "ማጣሪያዎችን አጽዳ")}
              </button>
            )}
          </div>
          
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <FiRefreshCw className="animate-spin w-6 h-6 text-blue-500" />
              <span className="ml-2 text-sm text-slate-600">{L("Loading students...", "ተማሪዎችን በመጫን ላይ...")}</span>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className={`text-center py-12 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <MdSchool className="w-12 h-12 mx-auto mb-3 text-slate-400" />
              <p className="text-sm text-slate-600">{L("No students found", "ምንም ተማሪዎች አልተገኙም")}</p>
              <p className="text-xs text-slate-500 mt-1">{L("Try adjusting your search or filters", "ፍለጋዎን ወይም ማጣሪያዎችዎን ያስተካክሉ")}</p>
            </div>
          ) : viewMode === 'grid' ? (
            // Grid View
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredStudents.map((student) => (
                <div 
                  key={student._id || student.id} 
                  className={`p-4 rounded-xl ${isDark ? 'bg-slate-800 hover:bg-slate-750' : 'bg-white hover:bg-slate-50'} shadow-sm transition group`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-semibold ${
                        student.status === 'active' 
                          ? (isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-600')
                          : (isDark ? 'bg-slate-700 text-slate-400' : 'bg-slate-200 text-slate-500')
                      }`}>
                        {student.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className={`font-medium text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {student.name}
                        </h4>
                        <p className="text-xs text-slate-500">{student.email}</p>
                        {student.studentId && (
                          <p className="text-[10px] text-slate-400 mt-0.5">ID: {student.studentId}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {student.fingerprintRegistered && (
                        <MdFingerprint className="w-4 h-4 text-purple-500" title={L("Fingerprint registered", "ጣት አሻራ ተመዝግቧል")} />
                      )}
                      {student.biometricRegistered && (
                        <MdFace className="w-4 h-4 text-orange-500" title={L("Face registered", "ፊት ተመዝግቧል")} />
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                        student.status === 'active'
                          ? (isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-700')
                          : (isDark ? 'bg-red-500/20 text-red-300' : 'bg-red-100 text-red-700')
                      }`}>
                        {student.status === 'active' ? L("Active", "ንቁ") : L("Inactive", "ዝግ")}
                      </span>
                      {student.department && (
                        <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {student.department}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleToggleStatus(student._id || student.id, student.status)}
                      className={`text-[10px] px-2 py-1 rounded transition opacity-0 group-hover:opacity-100 ${
                        student.status === 'active'
                          ? (isDark ? 'bg-red-500/20 text-red-300 hover:bg-red-500/30' : 'bg-red-100 text-red-700 hover:bg-red-200')
                          : (isDark ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200')
                      }`}
                    >
                      {student.status === 'active' ? L("Deactivate", "አቁም") : L("Activate", "አንቃ")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            // List View
            <SimpleTable
              columns={[
                { 
                  key: "name", 
                  label: L("Name", "ስም"),
                  formatter: (val, row) => (
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                        row.status === 'active' 
                          ? (isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-600')
                          : (isDark ? 'bg-slate-700 text-slate-400' : 'bg-slate-200 text-slate-500')
                      }`}>
                        {row.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{row.name}</p>
                        <p className="text-[10px] text-slate-500">{row.email}</p>
                      </div>
                    </div>
                  )
                },
                { key: "studentId", label: L("ID", "መታወቂያ") },
                { key: "department", label: L("Department", "ዲፓርትመንት") },
                { 
                  key: "biometric", 
                  label: L("Biometric", "ባዮሜትሪክ"),
                  formatter: (val, row) => (
                    <div className="flex gap-1">
                      {row.fingerprintRegistered && (
                        <MdFingerprint className="w-4 h-4 text-purple-500" />
                      )}
                      {row.biometricRegistered && (
                        <MdFace className="w-4 h-4 text-orange-500" />
                      )}
                      {!row.fingerprintRegistered && !row.biometricRegistered && (
                        <span className="text-[10px] text-slate-400">-</span>
                      )}
                    </div>
                  )
                },
                { 
                  key: "status", 
                  label: L("Status", "ሁኔታ"),
                  formatter: (val, row) => {
                    const isActive = row.status === 'active';
                    return (
                      <span className={`px-2 py-1 rounded-full text-[10px] font-semibold ${
                        isActive 
                          ? (isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-700")
                          : (isDark ? "bg-red-500/20 text-red-300" : "bg-red-100 text-red-700")
                      }`}>
                        {isActive ? L("Active", "ንቁ") : L("Inactive", "ዝግ")}
                      </span>
                    );
                  }
                },
                {
                  key: "actions",
                  label: L("Actions", "ተግባሮች"),
                  formatter: (val, row) => {
                    const isActive = row.status === 'active';
                    return (
                      <button
                        onClick={() => handleToggleStatus(row._id || row.id, row.status)}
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
              data={filteredStudents}
            />
          )}
        </div>
      </div>
    </Layout>
  );
};

