import React, { useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { FiUpload, FiCheckCircle, FiAlertCircle, FiRefreshCw } from "react-icons/fi";
import { MdSchool } from "react-icons/md";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

export const AdminImportStudents = () => {
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);

  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState([]);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === "text/csv") {
      setFile(selectedFile);
      setError("");
      parsePreview(selectedFile);
    } else {
      setError(L("Please select a valid CSV file", "የሚሰራ CSV ፋይል ይምረጡ"));
      setFile(null);
    }
  };

  const parsePreview = (csvFile) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const lines = text.split('\n').slice(0, 6); // Header + 5 rows preview
      const rows = lines.map(line => line.split(',').map(cell => cell.trim()));
      setPreview(rows);
    };
    reader.readAsText(csvFile);
  };

  const handleImport = async () => {
    if (!file) {
      setError(L("Please select a CSV file first", "እባክዎ መጀመሪያ CSV ፋይል ይምረጡ"));
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();
    formData.append("csvFile", file);

    try {
      const res = await API.post("/admin/students/import-registrar", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      setResult({
        success: true,
        imported: res.data.imported || 0,
        skipped: res.data.skipped || 0,
        errors: res.data.errors || [],
        defaultPassword: res.data.defaultPassword || "defaultPassword@123"
      });
    } catch (err) {
      setError(getErrorMessage(err, L("Import failed", "ማስገባት አልተሳካም")));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title={L("Import Students from Registrar", "ከሬጅስትራር ተማሪዎች ያስገቡ")}>
      <div className="max-w-4xl mx-auto p-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-500 rounded-full mb-4">
            <MdSchool className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {L("Import Registrar Students", "የሬጅስትራር ተማሪዎች ያስገቡ")}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {L("Upload CSV file from registrar to bulk create student accounts", "በጅምላ የተማሪ መለያዎችን ለመፍጠር ከሬጅስትራር CSV ፋይል ይጫኑ")}
          </p>
        </div>

        {/* CSV Requirements */}
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 mb-6">
          <h3 className="text-sm font-semibold text-blue-800 dark:text-blue-200 mb-2">
            {L("CSV File Requirements", "የCSV ፋይል መስፈርቶች")}
          </h3>
          <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
            <li>• {L("Required columns: name, email, studentId, registrarId, department, year, program, status", "አስፈላጊ ዓምዶች: name, email, studentId, registrarId, department, year, program, status")}</li>
            <li>• {L("Email must be institutional (@bdu.edu.et)", "ኢሜይል የተቋማዊ መሆን አለበት (@bdu.edu.et)")}</li>
            <li>• {L("Password column optional - default will be auto-generated", "የይለፍ ቃል አማራጭ - ካልተሞላ በራስ ሰር ይፈጠራል")}</li>
          </ul>
        </div>

        {/* Upload Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
          <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center">
            <FiUpload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              {L("Drag & drop CSV file or click to browse", "CSV ፋይል ይጎትቱ እና ይጣሉ ወይም ለማስሳ pass ይጫኑ")}
            </p>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="hidden"
              id="csv-upload"
            />
            <label
              htmlFor="csv-upload"
              className="inline-block px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg cursor-pointer transition"
            >
              {L("Choose CSV File", "CSV ፋይል ይምረጡ")}
            </label>
            {file && (
              <p className="mt-4 text-sm text-green-600">
                ✓ {file.name} ({(file.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>
        </div>

        {/* Preview */}
        {preview.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
              {L("Preview (First 5 rows)", "ቅድመ ዕይታ (የመጀመሪያ 5 ተራዎች)")}
            </h3>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead className="bg-gray-100 dark:bg-gray-700">
                  <tr>
                    {preview[0]?.map((col, idx) => (
                      <th key={idx} className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                  {preview.slice(1).map((row, rowIdx) => (
                    <tr key={rowIdx}>
                      {row.map((cell, cellIdx) => (
                        <td key={cellIdx} className="px-3 py-2 text-gray-600 dark:text-gray-400">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Import Button */}
        {file && (
          <div className="text-center mb-6">
            <button
              onClick={handleImport}
              disabled={loading}
              className="px-8 py-4 bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white font-bold rounded-lg transition flex items-center justify-center mx-auto"
            >
              {loading ? (
                <>
                  <FiRefreshCw className="animate-spin mr-2" />
                  {L("Importing...", "በማስገባት ላይ...")}
                </>
              ) : (
                <>
                  <FiUpload className="mr-2" />
                  {L("Import Registrar Students", "የሬጅስትራር ተማሪዎች ያስገቡ")}
                </>
              )}
            </button>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 rounded-lg p-6 mb-6">
            <div className="flex items-center mb-4">
              <FiCheckCircle className="w-8 h-8 text-green-500 mr-3" />
              <h3 className="text-lg font-semibold text-green-800 dark:text-green-400">
                {L("Import Completed!", "ማስገባት ተጠናቅቋል!")}
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-green-600">{result.imported}</p>
                <p className="text-xs text-gray-600">{L("Imported", "የተገቡ")}</p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-yellow-600">{result.skipped}</p>
                <p className="text-xs text-gray-600">{L("Skipped", "የተቋረጡ")}</p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-blue-600">{result.defaultPassword}</p>
                <p className="text-xs text-gray-600">{L("Default Password", "ነባራዊ ይለፍ ቃል")}</p>
              </div>
            </div>
            {result.errors.length > 0 && (
              <div className="mt-4">
                <h4 className="text-sm font-medium text-red-600 mb-2">{L("Errors", "ስህቶች")}</h4>
                <ul className="text-xs text-red-600 space-y-1">
                  {result.errors.map((err, idx) => (
                    <li key={idx}>• {err}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <FiAlertCircle className="w-5 h-5 text-red-500 mr-3" />
              <p className="text-red-800">{error}</p>
            </div>
          </div>
        )}

        {/* After Import Info */}
        <div className="mt-6 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-emerald-800 dark:text-emerald-200 mb-2">
            {L("After Import (Biometric Integration)", "ከማስገባት በኋላ (የባዮሜትሪክ መቀላቀል)")}
          </h4>
          <ul className="text-xs text-emerald-700 dark:text-emerald-300 space-y-1">
            <li>• {L("Students can now scan their fingerprint", "ተማሪዎች አሁን የጣት አሻራቸውን ሊያስሱ ይችላሉ")}</li>
            <li>• {L("System auto-matches fingerprint to imported profile", "ስርዓቱ በራስ ሰር የጣት አሻራውን ከገባው መገለጫ ጋር ያገናኛል")}</li>
            <li>• {L("Meal usage tracked (breakfast, lunch, dinner)", "የምግብ ጥቅም ይከታተላል (ቁርስ, ምሳ, እራት)")}</li>
          </ul>
        </div>
      </div>
    </Layout>
  );
};

export default AdminImportStudents;
