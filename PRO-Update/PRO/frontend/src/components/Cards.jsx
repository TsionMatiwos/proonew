import React from "react";
import { useDarkMode } from "../hooks/useDarkMode.js";

export const StatCard = ({ label, value, trend }) => {
  const isDark = useDarkMode();

  return (
    <div className={`glass-panel rounded-2xl p-5 flex flex-col gap-3 transition-all duration-300 ${isDark ? "hover:border-slate-500/80 hover:bg-slate-600/90" : "hover:shadow-2xl hover:scale-[1.02]"}`}>
      <p className={`text-[10px] uppercase tracking-widest font-bold ${isDark ? "text-slate-300" : "text-slate-500"}`}>{label}</p>
      <div className="flex items-end justify-between">
        <p className={`text-3xl font-bold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>{value}</p>
        {trend && (
          <p className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-50 text-emerald-600"}`}>
            {trend}
          </p>
        )}
      </div>
    </div>

  );
};

