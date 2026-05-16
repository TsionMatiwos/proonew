import React, { useEffect, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { FiAlertTriangle, FiPackage, FiRefreshCw } from "react-icons/fi";

export const StoreSupplies = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);

  const [supplies, setSupplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usageSummary, setUsageSummary] = useState(null);
  const [error, setError] = useState("");
  const [newItem, setNewItem] = useState({ name: "", unit: "kg", currentStock: 0, minThreshold: 0 });
  const [usageDraft, setUsageDraft] = useState({});

  const apiBase = isAdmin ? "/admin/store" : "/staff/store";

  function weekAgoIso() {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      const sumUrl = isAdmin ? "/admin/store/usage-summary" : "/staff/store/usage-summary";
      const [supRes, sumRes] = await Promise.all([
        API.get(`${apiBase}/supplies`),
        API.get(sumUrl, { params: { from: weekAgoIso(), to: new Date().toISOString() } }).catch(() => ({ data: null })),
      ]);
      setSupplies(Array.isArray(supRes.data) ? supRes.data : []);
      setUsageSummary(sumRes.data);
    } catch (e) {
      setError(getErrorMessage(e, L("Failed to load store.", "መጋዘንን መጫን አልተሳካም።")));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [isAdmin]);

  const lowStock = supplies.filter((s) => s.currentStock <= s.minThreshold);

  const handleLogUsage = async (id) => {
    const qty = Number(usageDraft[id]);
    if (!Number.isFinite(qty) || qty <= 0) {
      alert(L("Enter a positive quantity.", "አዎንታዊ ብዛት ያስገቡ።"));
      return;
    }
    try {
      await API.post(`${apiBase}/supplies/${id}/usage`, { quantity: qty });
      setUsageDraft((d) => ({ ...d, [id]: "" }));
      await load();
    } catch (e) {
      alert(getErrorMessage(e, L("Failed to log usage.", "መጠቀም መመዝገብ አልተሳካም።")));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!newItem.name.trim()) return;
    try {
      await API.post("/admin/store/supplies", newItem);
      setNewItem({ name: "", unit: "kg", currentStock: 0, minThreshold: 0 });
      await load();
    } catch (e) {
      alert(getErrorMessage(e, L("Failed to add supply.", "አቅርቦት መጨመር አልተሳካም።")));
    }
  };

  const handleUpdateStock = async (id, field, value) => {
    if (!isAdmin) return;
    try {
      await API.put(`/admin/store/supplies/${id}`, { [field]: value });
      await load();
    } catch (e) {
      alert(getErrorMessage(e, L("Failed to update.", "ማዘመን አልተሳካም።")));
    }
  };

  const alertAdminsMissing = async () => {
    const names = lowStock.map((s) => s.name).join(", ");
    if (!names) {
      alert(L("No low-stock items.", "ዝቅተኛ ክምችት የለም።"));
      return;
    }
    try {
      await API.post("/staff/notifications", {
        message: L(
          `Food store — low or missing supply: ${names}. Please review stock and re-order.`,
          `የምግብ መጋዘን — ዝቅተኛ ወይም የጎደለ አቅርቦት፡ ${names}። እባክዎ ይመልከቱ።`
        ),
        type: "warning",
        audience: "admin",
      });
      alert(L("Administrators have been notified.", "አስተዳዳሪዎች ተሳውቀዋል።"));
    } catch (e) {
      alert(getErrorMessage(e, L("Could not send alert.", "ማሳወቂያ መላክ አልተሳካም።")));
    }
  };

  return (
    <Layout title={L("Store & Supplies", "መጋዘን እና አቅርቦቶች")}>
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 text-sm">{error}</div>
      )}

      {lowStock.length > 0 && (
        <div
          className={`mb-4 p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 ${
            isDark ? "bg-amber-950/40 border border-amber-800/50" : "bg-amber-50 border border-amber-200"
          }`}
        >
          <div className="flex items-start gap-2">
            <FiAlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className={`text-sm font-semibold ${isDark ? "text-amber-200" : "text-amber-900"}`}>
                {L("Low or missing supply", "ዝቅተኛ ወይም የጎደለ አቅርቦት")}
              </p>
              <p className={`text-xs ${isDark ? "text-amber-100/90" : "text-amber-800"}`}>
                {lowStock.map((s) => `${s.name} (${s.currentStock} ${s.unit})`).join(" · ")}
              </p>
            </div>
          </div>
          <button type="button" onClick={alertAdminsMissing} className="btn-primary bg-amber-600 hover:bg-amber-700 text-xs">
            {L("Notify administrators", "አስተዳዳሪዎችን አሳውቅ")}
          </button>
        </div>
      )}

      <div className="flex justify-end mb-2">
        <button type="button" onClick={load} className={`p-2 rounded-lg ${isDark ? "hover:bg-slate-700" : "hover:bg-slate-100"}`}>
          <FiRefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {isAdmin && (
        <form onSubmit={handleCreate} className="glass-panel rounded-2xl p-4 mb-4 grid md:grid-cols-5 gap-2 items-end">
          <div className="md:col-span-2 space-y-1 text-xs">
            <label className={isDark ? "text-slate-200" : "text-slate-700"}>{L("New item name", "አዲስ ዕቃ ስም")}</label>
            <input className="input" value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} required />
          </div>
          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-200" : "text-slate-700"}>{L("Unit", "ክፍል")}</label>
            <input className="input" value={newItem.unit} onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })} />
          </div>
          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-200" : "text-slate-700"}>{L("Stock", "ክምችት")}</label>
            <input
              type="number"
              className="input"
              value={newItem.currentStock}
              onChange={(e) => setNewItem({ ...newItem, currentStock: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1 text-xs">
            <label className={isDark ? "text-slate-200" : "text-slate-700"}>{L("Min threshold", "ዝቅተኛ ገደብ")}</label>
            <input
              type="number"
              className="input"
              value={newItem.minThreshold}
              onChange={(e) => setNewItem({ ...newItem, minThreshold: Number(e.target.value) })}
            />
          </div>
          <button type="submit" className="btn-primary md:col-span-5 w-full md:w-auto text-xs">
            {L("Add supply", "አቅርቦት ጨምር")}
          </button>
        </form>
      )}

      <div className="glass-panel rounded-2xl overflow-hidden mb-4">
        <table className={`min-w-full text-sm ${isDark ? "text-slate-100" : "text-slate-900"}`}>
          <thead className={isDark ? "bg-slate-800" : "bg-slate-100"}>
            <tr>
              <th className="px-3 py-2 text-left text-[10px] uppercase">{L("Item", "ዕቃ")}</th>
              <th className="px-3 py-2 text-left text-[10px] uppercase">{L("Unit", "ክፍል")}</th>
              <th className="px-3 py-2 text-left text-[10px] uppercase">{L("Stock", "ክምችት")}</th>
              <th className="px-3 py-2 text-left text-[10px] uppercase">{L("Minimum", "ዝቅተኛ")}</th>
              {isAdmin && <th className="px-3 py-2 text-left text-[10px] uppercase">{L("Adjust", "ስተካከል")}</th>}
              <th className="px-3 py-2 text-left text-[10px] uppercase">{L("Use (qty)", "መጠቀም")}</th>
            </tr>
          </thead>
          <tbody>
            {supplies.map((s) => (
              <tr key={s._id} className={isDark ? "border-t border-slate-700" : "border-t border-slate-200"}>
                <td className="px-3 py-2">
                  <span className="inline-flex items-center gap-2">
                    <FiPackage className="w-4 h-4 text-slate-400" />
                    {s.name}
                  </span>
                </td>
                <td className="px-3 py-2">{s.unit}</td>
                <td className="px-3 py-2 font-semibold">{s.currentStock}</td>
                <td className="px-3 py-2">{s.minThreshold}</td>
                {isAdmin && (
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      className="text-[10px] text-blue-500 underline"
                      onClick={() => {
                        const v = prompt(L("New stock value", "አዲስ የክምችት እሴት"), String(s.currentStock));
                        if (v === null) return;
                        handleUpdateStock(s._id, "currentStock", Math.max(0, Number(v)));
                      }}
                    >
                      {L("Set stock", "ክምችት አስተካክል")}
                    </button>
                  </td>
                )}
                <td className="px-3 py-2">
                  <div className="flex gap-1 items-center">
                    <input
                      type="number"
                      className="input w-20 text-xs py-1"
                      min={1}
                      placeholder="0"
                      value={usageDraft[s._id] ?? ""}
                      onChange={(e) => setUsageDraft((d) => ({ ...d, [s._id]: e.target.value }))}
                    />
                    <button type="button" className="btn-primary text-[10px] py-1 px-2" onClick={() => handleLogUsage(s._id)}>
                      {L("Log", "መዝገብ")}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && supplies.length === 0 && (
              <tr>
                <td colSpan={isAdmin ? 6 : 5} className="px-3 py-6 text-center text-xs opacity-70">
                  {L("No supplies yet.", "እስካሁን አቅርቦት የለም።")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {usageSummary?.bySupply?.length > 0 && (
        <div className="glass-panel rounded-2xl p-4">
          <h3 className={`text-sm font-semibold mb-2 ${isDark ? "text-white" : "text-slate-900"}`}>
            {L("Store usage (last 7 days)", "የመጋዘን መጠቀም (7 ቀን)")}
          </h3>
          <ul className="text-xs space-y-1">
            {usageSummary.bySupply.map((row) => (
              <li key={row.supplyId || row.name}>
                <strong>{row.name}</strong>: {row.totalUsed} {row.unit}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Layout>
  );
};
