import React, { useEffect, useRef, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { FiCamera, FiCameraOff, FiUser, FiCheckCircle, FiAlertCircle, FiRefreshCw, FiShield, FiZap } from "react-icons/fi";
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

export const StudentFaceRegister = () => {
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [hasFaceEmbedding, setHasFaceEmbedding] = useState(false);
  const [detectionInterval, setDetectionInterval] = useState(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [registrationProgress, setRegistrationProgress] = useState(0);
  const [capturedImages, setCapturedImages] = useState(0);
  const normalizeEmbedding = (arr) => {
    const norm = Math.sqrt(arr.reduce((sum, v) => sum + (v * v), 0));
    if (!norm) return arr;
    return arr.map((v) => v / norm);
  };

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

  // Check if user already has face embedding
  useEffect(() => {
    const checkFaceEmbedding = async () => {
      try {
        const res = await API.get("/student/profile");
        setHasFaceEmbedding(Boolean(res.data?.hasFaceEmbedding || res.data?.faceRegistered));
      } catch (err) {
        console.error(err);
      }
    };
    checkFaceEmbedding();
  }, []);

  // Start webcam
  useEffect(() => {
    const startVideo = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: "user"
          }
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setIsStreaming(true);
        }
      } catch (e) {
        console.error(e);
        setError(L("Cannot access camera. Please allow camera permission.", "ወደ ካሜራ መዳረሻ አይቻልም። እባክህ የካሜራ ፍቃድ ስጥ።"));
        setIsStreaming(false);
      }
    };
    startVideo();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
      if (detectionInterval) {
        clearInterval(detectionInterval);
      }
    };
  }, []);

  // Enhanced live face detection
  useEffect(() => {
    if (!modelsLoaded || !videoRef.current || !canvasRef.current) return;

    const detectFace = async () => {
      try {
        const faceapi = await ensureFaceApiLoaded();
        const detections = await faceapi
          .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({ inputSize: 320 }))
          .withFaceLandmarks()
          .withFaceDescriptor();

        const canvas = canvasRef.current;
        const video = videoRef.current;
        const ctx = canvas.getContext("2d");

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (detections) {
          setFaceDetected(true);
          const box = detections.detection.box;
          
          // Enhanced face detection visualization
          ctx.strokeStyle = "#10b981";
          ctx.lineWidth = 3;
          ctx.strokeRect(box.x, box.y, box.width, box.height);
          
          // Add corner indicators
          const cornerLength = 20;
          ctx.beginPath();
          // Top-left corner
          ctx.moveTo(box.x, box.y + cornerLength);
          ctx.lineTo(box.x, box.y);
          ctx.lineTo(box.x + cornerLength, box.y);
          // Top-right corner
          ctx.moveTo(box.x + box.width - cornerLength, box.y);
          ctx.lineTo(box.x + box.width, box.y);
          ctx.lineTo(box.x + box.width, box.y + cornerLength);
          // Bottom-left corner
          ctx.moveTo(box.x, box.y + box.height - cornerLength);
          ctx.lineTo(box.x, box.y + box.height);
          ctx.lineTo(box.x + cornerLength, box.y + box.height);
          // Bottom-right corner
          ctx.moveTo(box.x + box.width - cornerLength, box.y + box.height);
          ctx.lineTo(box.x + box.width, box.y + box.height);
          ctx.lineTo(box.x + box.width, box.y + box.height - cornerLength);
          ctx.stroke();

          // Draw landmarks with enhanced visibility
          if (detections.landmarks) {
            ctx.fillStyle = "#10b981";
            detections.landmarks.positions.forEach(point => {
              ctx.beginPath();
              ctx.arc(point.x, point.y, 3, 0, 2 * Math.PI);
              ctx.fill();
            });
          }

          // Add confidence indicator
          ctx.fillStyle = "#10b981";
          ctx.font = "14px Inter";
          ctx.fillText("Face Detected", box.x, box.y - 10);
        } else {
          setFaceDetected(false);
        }
      } catch (e) {
        // Silent fail for live detection
      }
    };

    const interval = setInterval(detectFace, 100);
    setDetectionInterval(interval);

    return () => clearInterval(interval);
  }, [modelsLoaded]);

  const handleRegisterFace = async () => {
    if (!modelsLoaded || !videoRef.current || !faceDetected) {
      setError(L("Please align your face with the camera and ensure clear visibility.", "እባክህ ፊትህን ከካሜራው ፊት ለፊት አስቀምጥ እና ግልጽ ያለ መሆንን ያረጋግጡ"));
      return;
    }

    setLoading(true);
    setError("");
    setSuccess(false);
    setRegistrationProgress(0);

    try {
      // Simulate progressive registration
      for (let i = 0; i <= 100; i += 20) {
        setRegistrationProgress(i);
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      const faceapi = await ensureFaceApiLoaded();

      // Capture multiple descriptors and average them to improve recognition stability
      const descriptors = [];
      for (let sample = 0; sample < 3; sample += 1) {
        const det = await faceapi
          .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({ inputSize: 320 }))
          .withFaceLandmarks()
          .withFaceDescriptor();
        if (det?.descriptor) descriptors.push(Array.from(det.descriptor));
        await new Promise((resolve) => setTimeout(resolve, 150));
      }

      if (descriptors.length < 2) {
        setError(L("Face capture quality is low. Keep still and try again.", "የፊት ምስል ጥራት ዝቅተኛ ነው። እባክህ ዝም ብለህ ቆም እና እንደገና ሞክር።"));
        return;
      }

      const averaged = descriptors[0].map((_, i) => {
        const total = descriptors.reduce((sum, vec) => sum + vec[i], 0);
        return total / descriptors.length;
      });
      const embeddingArray = normalizeEmbedding(averaged);
      await API.put("/student/face-embedding", { embedding: embeddingArray });

      setSuccess(true);
      setHasFaceEmbedding(true);
      setCapturedImages(capturedImages + 1);
      setTimeout(() => setSuccess(false), 5000);
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, L("Face registration failed.", "ፊትን ማመዝገብ አልተሳካም")));
    } finally {
      setLoading(false);
      setRegistrationProgress(0);
    }
  };

  const handleRetakePhoto = () => {
    setCapturedImages(0);
    setSuccess(false);
    setError("");
  };

  return (
    <Layout title={L("Student • Face Registration", "ተማሪ • ፊት መመዝገብ")}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white">
              <FiCamera size={28} />
            </div>
            <div className="text-left">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                {L("Face Registration", "ፊት መመዝገብ")}
              </h1>
              <p className="text-muted">
                {L("Face registration is required to use cafe services.", "የካፌ አገልግሎት ለመጠቀም የፊት ምዝገባ ያስፈልግዎታል")}
              </p>
            </div>
          </div>
        </div>

        {/* Main Registration Card */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Camera Section */}
          <div className="card">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <FiCamera className="text-blue-500" />
                  {L("Camera View", "ካሜራ እይታ")}
                </h3>
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${
                  isStreaming 
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" 
                    : "bg-red-500/20 text-red-400 border border-red-500/30"
                }`}>
                  <div className={`w-2 h-2 rounded-full ${isStreaming ? "bg-emerald-400 animate-pulse" : "bg-red-400"}`} />
                  {isStreaming ? L("Live", "በማስተላለፍ ላይ") : L("Off", "ጠፍቷል")}
                </div>
              </div>

              <div className="relative rounded-xl overflow-hidden bg-slate-900">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-auto object-cover"
                  style={{ maxHeight: "400px" }}
                />
                <canvas
                  ref={canvasRef}
                  className="absolute top-0 left-0 w-full h-full pointer-events-none"
                  style={{ maxHeight: "400px" }}
                />
                
                {/* Face Detection Indicator */}
                <div className="absolute top-4 right-4">
                  <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm ${
                    faceDetected 
                      ? "bg-emerald-500/80 text-white" 
                      : "bg-slate-500/80 text-white"
                  }`}>
                    <FiUser size={12} />
                    {faceDetected ? L("Face detected", "ፊ቉ ተገኝቷል") : L("Detecting face...", "ፊት ያስገኛል")}
                  </div>
                </div>
              </div>

              {/* Registration Progress */}
              {loading && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted">{L("Registering...", "በማመዝገብ ላይ...")}</span>
                    <span className="font-semibold">{registrationProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${registrationProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Instructions and Actions */}
          <div className="space-y-6">
            {/* Instructions */}
            <div className="card">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <FiShield className="text-purple-500" />
                  {L("Instructions", "መመሪያዎች")}
                </h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-semibold mt-0.5">
                      1
                    </div>
                    <p className="text-sm text-muted flex-1">
                      {L("Keep your face centered and clearly visible.", "ፊትህን ከካሜራው ፊት ለፊት በግልጽ ያስቀምጥ")}
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-semibold mt-0.5">
                      2
                    </div>
                    <p className="text-sm text-muted flex-1">
                      {L("Ensure your face is well-lit.", "ብርሃኑን ከፊትህ በትክክል ያረጋግጡ")}
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-semibold mt-0.5">
                      3
                    </div>
                    <p className="text-sm text-muted flex-1">
                      {L("Click the Face Registration button.", "\"ፊት ምዝገባ\" የሚለውን ቁልፍ ይጫኑ")}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Status Messages */}
            {hasFaceEmbedding && (
              <div className="success-glow rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <FiCheckCircle className="text-emerald-400" size={20} />
                  <div>
                    <p className="text-sm font-semibold text-emerald-400">
                      {L("Your face is already registered.", "ፊትህ ቀድሞውኑ ተመዝግቧል")}
                    </p>
                    <p className="text-xs text-emerald-300">
                      {L("Click below to register again.", "አዲስ ፊት ለመመዝገብ ከዚህ በታች ያለውን ቁልፍ ይጫን")}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="error-glow rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <FiAlertCircle className="text-red-400" size={20} />
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              </div>
            )}

            {success && (
              <div className="success-glow rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <FiCheckCircle className="text-emerald-400" size={20} />
                  <div>
                    <p className="text-sm font-semibold text-emerald-400">
                      {L("Face registered successfully!", "ፊትህ በተሳካ ሁኔታ ተመዝግቧል!")}
                    </p>
                    <p className="text-xs text-emerald-300">
                      {L("You can now use cafe services.", "አሁን የካፌ አገልግሎትን መጠቀም ትችላለህ")}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-3">
              <button
                onClick={handleRegisterFace}
                disabled={loading || !modelsLoaded || !faceDetected}
                className="btn-primary w-full py-4 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <FiRefreshCw className="animate-spin" size={18} />
                    {L("Registering...", "በማመዝገብ ላይ...")}
                  </>
                ) : (
                  <>
                    <FiCamera size={18} />
                    {L("Face Registration", "ፊት ምዝገባ")}
                  </>
                )}
              </button>

              {hasFaceEmbedding && (
                <button
                  onClick={handleRetakePhoto}
                  disabled={loading}
                  className="w-full py-3 rounded-xl border border-slate-300 dark:border-slate-600 text-sm font-semibold transition-all hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                  {L("Register Again", "እንደገና ይጫኑ")}
                </button>
              )}
            </div>

            {/* Loading Status */}
            {!modelsLoaded && (
              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  <FiZap className="animate-pulse" size={16} />
                  <span className="text-sm font-semibold">{L("Loading models...", "ሞዴሎችን በመጫን ላይ...")}</span>
                </div>
                <p className="text-xs text-muted">
                  {L("Internet is required on first load.", "የመጀመሪያው ጊዜ ኢንተርኔት ያስፈልጋል")}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};
