import React from "react";
import { useDarkMode } from "../hooks/useDarkMode.js";

export const SimpleTable = ({ columns, data }) => {
  const isDark = useDarkMode();
  const safeData = Array.isArray(data) ? data : [];

  return (
    <div className="glass-panel rounded-2xl overflow-hidden">
      <table className={`min-w-full divide-y text-sm ${isDark ? "divide-slate-800/50" : "divide-slate-200"}`}>
        <thead className={isDark ? "bg-slate-900/50" : "bg-slate-50"}>

          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-4 py-3 text-left text-[10px] font-bold tracking-widest uppercase ${isDark ? "text-slate-400" : "text-slate-500"}`}

              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={`divide-y ${isDark ? "divide-slate-800/50 bg-slate-900/20" : "divide-slate-200 bg-white"}`}>
          {safeData.map((row, idx) => (
            <tr key={idx} className={`transition-colors duration-150 ${isDark ? "hover:bg-slate-800/40" : "hover:bg-slate-50"}`}>
              {columns.map((col) => (
                <td key={col.key} className={`px-4 py-3 text-xs ${isDark ? "text-slate-200" : "text-slate-900"}`}>
                  {col.formatter ? col.formatter(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}

          {safeData.length === 0 && (
            <tr>
              <td
                className={`px-4 py-4 text-center text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}
                colSpan={columns.length}
              >
                No data
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

