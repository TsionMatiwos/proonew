import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { FiCheckCircle, FiAlertCircle, FiRefreshCw } from "react-icons/fi";

const createChallenge = () => {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return arr;
};

export const StudentBiometricSession = () => {
  const { sessionId } = useParams();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);

  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [error, setError] = useState("");
  const [session, setSession] = useState(null);
  const [approved, setApproved] = useState(false);

  const canApprove = session?.status === "pending" && !approved;

  const statusLabel = useMemo(() => {
    if (!session) return "";
    if (session.status === "verified") return L("Verified", "ተረጋግጧል");
    if (session.status === "expired") return L("Expired", "ጊዜው አልፏል");
    return L("Pending", "በመጠባበቅ ላይ");
  }, [session, lang]);

  const loadStatus = async ({ silent = false } = {}) => {
    try {
      if (!silent) setStatusLoading(true);
      const res = await API.get(`/biometric/session/${sessionId}/status`);
      setSession(res.data);
      if (res.data?.status === "verified") setApproved(true);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, L("Failed to load verification session.", "የማረጋገጫ ሴሽን መጫን አልተሳካም።")));
    } finally {
      if (!silent) setStatusLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, [sessionId]);

  useEffect(() => {
    if (!session || session.status !== "pending") return undefined;
    const id = setInterval(() => loadStatus({ silent: true }), 2500);
    return () => clearInterval(id);
  }, [session?.status, sessionId]);

  const attemptDeviceBiometric = async () => {
    if (!window.PublicKeyCredential || !navigator.credentials?.get) return false;
    try {
      await navigator.credentials.get({
        publicKey: {
          challenge: createChallenge(),
          userVerification: "required",
          timeout: 15000,
          // Allows discoverable credentials / cross-device where supported
          allowCredentials: [],
        },
      });
      return true;
    } catch {
      return false;
    }
  };

  const handleApprove = async () => {
    setLoading(true);
    setError("");
    try {
      const biometricUsed = await attemptDeviceBiometric();
      await API.post(`/biometric/session/${sessionId}/approve`, {
        deviceBiometricUsed: biometricUsed,
      });
      setApproved(true);
      await loadStatus({ silent: true });
    } catch (err) {
      setError(getErrorMessage(err, L("Failed to approve verification session.", "የማረጋገጫ ሴሽን ማፅደቅ አልተሳካም።")));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title={L("Biometric Session", "የባዮሜትሪክ ሴሽን")}>
      <div className="max-w-xl mx-auto space-y-4">
        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <h3 className="text-lg font-semibold">{L("Phone Approval", "የስልክ ማፅደቅ")}</h3>
          {statusLoading ? (
            <p className="text-sm opacity-80">{L("Loading session...", "ሴሽን በመጫን ላይ...")}</p>
          ) : (
            <>
              <p className="text-sm">
                <strong>{L("Status:", "ሁኔታ:")}</strong> {statusLabel}
              </p>
              {session?.student && (
                <p className="text-sm">
                  <strong>{L("Student:", "ተማሪ:")}</strong> {session.student.name} ({session.student.studentId})
                </p>
              )}
              {session?.mealType && (
                <p className="text-sm">
                  <strong>{L("Meal:", "ምግብ:")}</strong> {session.mealType}
                </p>
              )}
            </>
          )}
        </div>

        {error && (
          <div className="glass-panel rounded-2xl p-4 text-sm text-red-300 flex items-center gap-2">
            <FiAlertCircle /> {error}
          </div>
        )}

        <div className="glass-panel rounded-2xl p-5">
          {session?.status === "verified" || approved ? (
            <div className="text-emerald-300 text-sm flex items-center gap-2">
              <FiCheckCircle />
              {L("Approved. Staff screen will update automatically.", "ፀድቋል። የሰራተኛው ማያ ገጽ በራሱ ይዘምናል።")}
            </div>
          ) : session?.status === "expired" ? (
            <div className="text-amber-300 text-sm flex items-center gap-2">
              <FiAlertCircle />
              {L("Session expired. Ask staff to generate a new QR/session link.", "ሴሽኑ ጊዜው አልፏል። ሰራተኛው አዲስ ሊንክ/QR እንዲፈጥር ይጠይቁ።")}
            </div>
          ) : (
            <button
              type="button"
              className="btn-primary w-full text-sm disabled:opacity-70"
              onClick={handleApprove}
              disabled={!canApprove || loading}
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <FiRefreshCw className="animate-spin" />
                  {L("Approving...", "በማፅደቅ ላይ...")}
                </span>
              ) : (
                L("Approve Verification on This Phone", "በዚህ ስልክ ላይ ማረጋገጫ አፅድቅ")
              )}
            </button>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default StudentBiometricSession;
