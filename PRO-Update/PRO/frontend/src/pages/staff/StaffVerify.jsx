import React, { useEffect, useRef, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { useDarkMode } from "../../hooks/useDarkMode.js";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";


// Load face-api.js from CDN once and expose as window.faceapi
async function ensureFaceApiLoaded() {
  if (window.faceapi) return window.faceapi;
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js";
    script.async = true;
    script.onload = resolve;
    script.onerror = reject;
    document.body.appendChild(script);
  });
  return window.faceapi;
}

export const StaffVerify = () => {
  const isDark = useDarkMode();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [matchedStudent, setMatchedStudent] = useState(null);
  const [error, setError] = useState("");
  const [faceDetected, setFaceDetected] = useState(false);
  const [autoVerify, setAutoVerify] = useState(true);
  const [lastVerifiedId, setLastVerifiedId] = useState(null);
  const [cooldown, setCooldown] = useState(false);
  const [recognitionResults, setRecognitionResults] = useState(null);
  const verifyingRef = useRef(false);


  // Load face-api.js models
  useEffect(() => {
    const loadModels = async () => {
      try {
        const faceapi = await ensureFaceApiLoaded();
        const MODEL_URL = "https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@0.22.2/weights";
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        ]);
        setModelsLoaded(true);
      } catch (e) {
        console.error(e);
        setError(L("Failed to load face models. Check internet connection.", "የፊት ማወቅ ሞዴሎችን ማስጫን አልተሳካም። እባክህ የኢንተርኔት ግንኙነትን ማረጋገጥ።"));
      }
    };
    loadModels();
  }, []);

  // Start webcam
  useEffect(() => {
    const startVideo = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" }
        });
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (e) {
        console.error(e);
        setError(L("Cannot access camera. Please allow camera permission.", "ወደ ካሜራ መዳረሻ አይቻልም። እባክህ የካሜራ ፍቃድ ስጥ።"));
      }
    };
    startVideo();
    return () => {
      if (videoRef.current?.srcObject) videoRef.current.srcObject.getTracks().forEach(t => t.stop());
    };
  }, []);

  // Real-time detection & recognition loop
  useEffect(() => {
    if (!modelsLoaded || !videoRef.current || !canvasRef.current) return;

    const detectAndRecognize = async () => {
      try {
        const faceapi = await ensureFaceApiLoaded();
        const detection = await faceapi
          .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({ inputSize: 320 }))
          .withFaceLandmarks()
          .withFaceDescriptor();

        const canvas = canvasRef.current;
        const video = videoRef.current;
        const ctx = canvas.getContext("2d");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (detection) {
          setFaceDetected(true);
          const { box } = detection.detection;

          // Draw Box
          ctx.strokeStyle = recognitionResults ? "#10b981" : "#3b82f6";
          ctx.lineWidth = 4;
          ctx.strokeRect(box.x, box.y, box.width, box.height);

          // Draw Label Overlay
          if (recognitionResults) {
            ctx.fillStyle = "#10b981";
            ctx.fillRect(box.x, box.y - 30, box.width, 30);
            ctx.fillStyle = "white";
            ctx.font = "bold 14px sans-serif";
            ctx.fillText(recognitionResults.name, box.x + 10, box.y - 10);
          } else if (loading) {
            ctx.fillStyle = "#3b82f6";
            ctx.fillRect(box.x, box.y - 30, box.width, 30);
            ctx.fillStyle = "white";
            ctx.font = "12px sans-serif";
            ctx.fillText(L("Verifying...", "በማረጋገጥ ላይ..."), box.x + 10, box.y - 10);
          }

          // Trigger Auto-Verify
          if (autoVerify && !loading && !cooldown && !verifyingRef.current) {
            performRecognition(detection.descriptor);
          }
        } else {
          setFaceDetected(false);
          if (!loading) setRecognitionResults(null);
        }
      } catch (e) { /* Silent fail */ }
    };

    const interval = setInterval(detectAndRecognize, 150);
    return () => clearInterval(interval);
  }, [modelsLoaded, autoVerify, loading, cooldown, recognitionResults]);

  const performRecognition = async (descriptor) => {
    if (verifyingRef.current) return;
    verifyingRef.current = true;
    setLoading(true);
    try {
      const embeddingArray = Array.from(descriptor);
      const res = await API.post("/staff/verify-face", { embedding: embeddingArray });
      const student = res.data.student;
      setMatchedStudent(student);
      setRecognitionResults(student);

      // Cooldown to avoid spamming
      setCooldown(true);
      setTimeout(() => {
        setCooldown(false);
        setRecognitionResults(null);
      }, 5000);
    } catch (err) {
      if (err.response?.status !== 404) {
        setError(getErrorMessage(err, L("Verification failed.", "ማረጋገጥ አልተሳካም")));
      }
    } finally {
      verifyingRef.current = false;
      setLoading(false);
    }
  };

  const handleCaptureAndVerify = async () => {
    if (!modelsLoaded || !videoRef.current) return;
    setLoading(true);
    setError("");
    try {
      const faceapi = await ensureFaceApiLoaded();
      const det = await faceapi.detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions()).withFaceDescriptor();
      if (!det) throw new Error(L("No face detected.", "ፊት አልተገኘም"));
      await performRecognition(det.descriptor);
    } catch (err) {
      setError(err.message || L("Verification failed.", "ማረጋገጥ አልተሳካም"));
    } finally {
      setLoading(false);
    }
  };

  const handleMarkMeal = async (mealType) => {
    if (!matchedStudent) return;
    try {
      await API.post("/staff/mark-meal", { studentId: matchedStudent.id, mealType });
      const mealName = mealType === "Breakfast" ? L("Breakfast", "ቁርስ") : mealType === "Lunch" ? L("Lunch", "ምሳ") : L("Dinner", "እራት");
      alert(L(`Success: ${matchedStudent.name} marked for ${mealName}.`, `✓ ${matchedStudent.name} ለ${mealName} ተመዝግቧል`));
      setMatchedStudent(null);
      setRecognitionResults(null);
    } catch (err) {
      alert(getErrorMessage(err, L("Failed to mark meal.", "ምግብን ማመዝገብ አልተሳካም")));
    }
  };


  return (
    <Layout title={L("Cafe Staff • Face Verification", "የካፌ ሰራተኛ • በፊት ማረጋገጥ")}>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="glass-panel rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className={`text-sm font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
              {L("Face Verification Station", "የፊት ማረጋገጥ ጣቢያ")}
            </h3>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={autoVerify}
                onChange={() => setAutoVerify(!autoVerify)}
              />
              <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
              <span className={`ml-2 text-[10px] font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                {L("Auto-Verify", "ራስ-ሰር ማረጋገጥ")} {autoVerify ? L("ON", "በርቷል") : L("OFF", "ጠፍቷል")}
              </span>
            </label>
          </div>
          <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
            {L("When a face is detected, verification runs automatically. A 5-second cooldown prevents repeated scans.", "ካሜራው ፊትን ሲያገኝ በራሱ ያረጋግጣል። የቆይታ ጊዜ (5 ሰከንድ) በየማረጋገጫው መካከል ይኖራል።")}
          </p>

          <div className="relative">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={`rounded-xl border-2 w-full h-auto object-cover ${isDark ? "border-slate-700/50 bg-slate-900" : "border-slate-300 bg-black"}`}
              style={{ maxHeight: "400px" }}
            />
            <canvas
              ref={canvasRef}
              className="absolute top-0 left-0 w-full h-full pointer-events-none rounded-xl"
              style={{ maxHeight: "400px" }}
            />
            {faceDetected && (
              <div className={`absolute top-2 right-2 px-2 py-1 rounded text-xs font-semibold ${isDark ? "bg-emerald-500/90 text-white" : "bg-emerald-500 text-white"}`}>
                ✓ {L("Face detected", "ፊት ተገኝቷል")}
              </div>
            )}
          </div>
          {error && (
            <div className={`text-[11px] rounded-lg px-3 py-2 ${isDark ? "text-red-400 bg-red-950/40 border border-red-900/60" : "text-red-600 bg-red-50 border border-red-200"}`}>
              {error}
            </div>
          )}
          <button
            onClick={handleCaptureAndVerify}
            disabled={loading || !modelsLoaded || !faceDetected}
            className={`btn-primary w-full text-xs mt-2 ${!faceDetected && modelsLoaded ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            {loading ? L("Verifying...", "በማረጋገጥ ላይ...") : L("Capture and Verify", "ያዝ እና አረጋግጥ")}
          </button>
          {modelsLoaded && !faceDetected && (
            <p className={`text-[11px] mt-1 text-center ${isDark ? "text-yellow-400" : "text-yellow-600"}`}>
              ⚠ {L("No face detected. Please align your face with the camera.", "ፊት አልተገኘም። እባክህ ፊትህን ከካሜራው ፊት ለፊት አስቀምጥ።")}
            </p>
          )}
          {!modelsLoaded && (
            <p className={`text-[11px] mt-1 ${isDark ? "text-slate-200" : "text-slate-600"}`}>
              {L("Loading face models... Internet is required on first load.", "የፊት ማወቅ ሞዴሎችን በመጫን ላይ… የመጀመሪያው ጊዜ ኢንተርኔት ያስፈልጋል።")}
            </p>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-4 space-y-3">
          <h3 className={`text-sm font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>
            {L("Verification Result and Meal Marking", "የማረጋገጥ ውጤት እና የምግብ መገኘት")}
          </h3>
          {matchedStudent ? (
            <>
              <p className={`text-xs ${isDark ? "text-slate-100" : "text-slate-700"}`}>
                {L("Matched student:", "የተገናኘ ተማሪ:")}{" "}
                <span className={`font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>{matchedStudent.name}</span>{" "}
                <span className={isDark ? "text-slate-200" : "text-slate-600"}>({matchedStudent.email})</span>
              </p>
              <div className="flex flex-wrap gap-2 text-xs mt-2">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => handleMarkMeal("Breakfast")}
                >
                  {L("Mark Breakfast", "ቁርስ ምልክት አድርግ")}
                </button>
                <button
                  type="button"
                  className="btn-primary bg-emerald-500 hover:bg-emerald-600"
                  onClick={() => handleMarkMeal("Lunch")}
                >
                  {L("Mark Lunch", "ምሳ ምልክት አድርግ")}
                </button>
                <button
                  type="button"
                  className="btn-primary bg-slate-800 hover:bg-slate-700"
                  onClick={() => handleMarkMeal("Dinner")}
                >
                  {L("Mark Dinner", "እራት ምልክት አድርግ")}
                </button>
              </div>
            </>
          ) : (
            <p className={`text-xs ${isDark ? "text-slate-200" : "text-slate-600"}`}>
              {L("No student matched yet. Start verification from the camera panel.", "እስካሁን ምንም ተማሪ አልተገናኘም። ማረጋገጥን ለመጀግም በግራ በኩል ፊት ያዝ።")}
            </p>
          )}
        </div>
      </div>
    </Layout>
  );
};

