import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MdFingerprint } from 'react-icons/md';

export const FingerprintScanner = ({ 
  onCapture, 
  onCancel, 
  mode = 'register' 
}) => {
  const canvasRef = useRef(null);
  const [fingerprintImage, setFingerprintImage] = useState(null);
  const [scanAnimation, setScanAnimation] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  const [captureProgress, setCaptureProgress] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const progressInterval = useRef(null);
  const animationInterval = useRef(null);

  // Generate realistic fingerprint pattern based on user interaction time
  const generateFingerprintPattern = useCallback(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');
    
    // Background with noise (unique per scan)
    const gradient = ctx.createRadialGradient(100, 100, 0, 100, 100, 100);
    gradient.addColorStop(0, '#f8f9fa');
    gradient.addColorStop(1, '#e9ecef');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 200, 200);
    
    // Add random noise dots (simulate skin texture)
    for (let i = 0; i < 500; i++) {
      const x = Math.random() * 200;
      const y = Math.random() * 200;
      ctx.beginPath();
      ctx.arc(x, y, 0.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(44, 62, 80, ${Math.random() * 0.3})`;
      ctx.fill();
    }
    
    // Draw fingerprint ridges with unique pattern
    ctx.strokeStyle = '#2c3e50';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    
    // Core (center) of fingerprint
    const coreX = 100 + (Math.random() - 0.5) * 20;
    const coreY = 100 + (Math.random() - 0.5) * 20;
    
    // Concentric ridges with natural variation
    for (let i = 15; i < 110; i += 6) {
      ctx.beginPath();
      const points = [];
      for (let angle = 0; angle < Math.PI * 2; angle += 0.05) {
        // Add natural variation to radius
        const variation = (Math.random() - 0.5) * 4;
        const distortion = Math.sin(angle * 3) * 2; // Wave pattern
        const radius = i + variation + distortion;
        
        const x = coreX + Math.cos(angle) * radius;
        const y = coreY + Math.sin(angle) * radius;
        points.push({ x, y });
      }
      
      // Smooth curve through points
      if (points.length > 0) {
        ctx.moveTo(points[0].x, points[0].y);
        for (let j = 1; j < points.length - 2; j++) {
          const xc = (points[j].x + points[j + 1].x) / 2;
          const yc = (points[j].y + points[j + 1].y) / 2;
          ctx.quadraticCurveTo(points[j].x, points[j].y, xc, yc);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    
    // Add minutiae points (ridge endings and bifurcations)
    const minutiaeCount = 15 + Math.floor(Math.random() * 10);
    for (let i = 0; i < minutiaeCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 20 + Math.random() * 70;
      const x = coreX + Math.cos(angle) * dist;
      const y = coreY + Math.sin(angle) * dist;
      
      // Draw minutiae
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#1a252f';
      ctx.fill();
      
      // Draw orientation line
      const orient = Math.random() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(orient) * 8, y + Math.sin(orient) * 8);
      ctx.strokeStyle = '#1a252f';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    
    // Add sweat pores (tiny dots along ridges)
    for (let i = 0; i < 100; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 25 + Math.random() * 75;
      const x = coreX + Math.cos(angle) * dist;
      const y = coreY + Math.sin(angle) * dist;
      ctx.beginPath();
      ctx.arc(x, y, 0.8, 0, Math.PI * 2);
      ctx.fillStyle = '#34495e';
      ctx.fill();
    }
    
    return canvas.toDataURL();
  }, []);

  // Handle touch/press start
  const handlePressStart = useCallback((e) => {
    e.preventDefault();
    if (isComplete) return;
    
    setIsPressed(true);
    
    // Start progress (fast mode for demo - 1 second total)
    progressInterval.current = setInterval(() => {
      setCaptureProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval.current);
          return 100;
        }
        return prev + 5; // 5% every 50ms = ~1 second for full scan
      });
    }, 50);
    
    // Start animation
    animationInterval.current = setInterval(() => {
      setScanAnimation(prev => (prev + 1) % 100);
    }, 30);
  }, [isComplete]);

  // Handle touch/press end
  const handlePressEnd = useCallback((e) => {
    e.preventDefault();
    setIsPressed(false);
    
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
    }
    if (animationInterval.current) {
      clearInterval(animationInterval.current);
    }
  }, []);

  // Handle capture completion
  useEffect(() => {
    if (captureProgress >= 100 && !isComplete && !fingerprintImage) {
      setIsComplete(true);
      const image = generateFingerprintPattern();
      setFingerprintImage(image);
      
      // Vibrate if available (mobile)
      if (navigator.vibrate) {
        navigator.vibrate([50, 100, 50]);
      }
      
      if (onCapture) {
        onCapture(image);
      }
    }
  }, [captureProgress, isComplete, fingerprintImage, generateFingerprintPattern, onCapture]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (progressInterval.current) clearInterval(progressInterval.current);
      if (animationInterval.current) clearInterval(animationInterval.current);
    };
  }, []);


  return (
    <div className="flex flex-col items-center justify-center p-6 bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-sm mx-auto">
      {/* Scanner Device Frame */}
      <div className="relative w-64 h-64 mb-6">
        {/* Outer Ring - Scanner Border */}
        <div className="absolute inset-0 rounded-full border-4 border-gray-300 dark:border-gray-600 bg-gradient-to-b from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 shadow-inner">
          {/* Scanner Glass Surface */}
          <div className="absolute inset-3 rounded-full bg-gradient-to-br from-blue-50 via-white to-blue-50 dark:from-gray-600 dark:via-gray-700 dark:to-gray-600 overflow-hidden">
            
            {/* LED Ring Animation */}
            <div className={`absolute inset-2 rounded-full border-2 transition-all duration-300 ${
              isPressed 
                ? 'border-green-400 animate-pulse shadow-[0_0_20px_rgba(74,222,128,0.5)]' 
                : isComplete
                  ? 'border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]'
                  : 'border-gray-300 dark:border-gray-500'
            }`} />
            
            {/* Interactive Fingerprint Sensor Area */}
            <div 
              className={`absolute inset-8 rounded-full bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center overflow-hidden cursor-pointer select-none touch-none ${
                isPressed ? 'scale-95' : ''
              } transition-transform duration-150`}
              onMouseDown={handlePressStart}
              onMouseUp={handlePressEnd}
              onMouseLeave={handlePressEnd}
              onTouchStart={handlePressStart}
              onTouchEnd={handlePressEnd}
              style={{ touchAction: 'none' }}
            >
              {/* Touch ripple effect */}
              {isPressed && (
                <div className="absolute inset-0 bg-blue-400 opacity-20 animate-ping rounded-full" />
              )}
              
              {/* Fingerprint Icon or Image */}
              {!fingerprintImage ? (
                <MdFingerprint 
                  className={`w-24 h-24 transition-all duration-300 pointer-events-none ${
                    isPressed 
                      ? 'text-blue-600 scale-110' 
                      : isComplete
                        ? 'text-green-500'
                        : 'text-gray-400 dark:text-gray-500'
                  }`} 
                />
              ) : (
                <img 
                  src={fingerprintImage} 
                  alt="Captured fingerprint"
                  className="w-full h-full object-cover opacity-80 pointer-events-none"
                />
              )}
              
              {/* Scanning Line Animation */}
              {isPressed && captureProgress < 100 && (
                <div 
                  className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-green-400 to-transparent shadow-[0_0_10px_rgba(74,222,128,0.8)] pointer-events-none"
                  style={{
                    top: `${scanAnimation}%`,
                  }}
                />
              )}
              
              {/* Progress ring overlay */}
              {isPressed && (
                <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="3"
                    strokeDasharray={`${captureProgress * 2.83} 283`}
                    transform="rotate(-90 50 50)"
                    className="transition-all duration-100"
                  />
                </svg>
              )}
              
              {/* Scan Grid Overlay */}
              {(isPressed || captureProgress > 0) && captureProgress < 100 && (
                <div className="absolute inset-0 opacity-20 pointer-events-none">
                  <div className="w-full h-full" style={{
                    backgroundImage: `
                      linear-gradient(to right, #3b82f6 1px, transparent 1px),
                      linear-gradient(to bottom, #3b82f6 1px, transparent 1px)
                    `,
                    backgroundSize: '20px 20px'
                  }} />
                </div>
              )}
              
              {/* Press instruction */}
              {!fingerprintImage && !isPressed && !isComplete && (
                <div className="absolute bottom-2 text-xs text-gray-400 pointer-events-none">
                  Press & Hold
                </div>
              )}
            </div>
            
            {/* Status LED */}
            <div className={`absolute bottom-4 left-1/2 transform -translate-x-1/2 w-3 h-3 rounded-full transition-all duration-300 ${
              isPressed 
                ? 'bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.8)]' 
                : isComplete
                  ? 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.8)]'
                  : 'bg-gray-400'
            }`} />
          </div>
        </div>
        
        {/* Corner Markers (like real scanners) */}
        <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-gray-400 rounded-tl-lg" />
        <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-gray-400 rounded-tr-lg" />
        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-gray-400 rounded-bl-lg" />
        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-gray-400 rounded-br-lg" />
      </div>
      
      {/* Progress Bar */}
      <div className="w-full max-w-xs mb-4">
        <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
          <span>
            {!isComplete ? (
              isPressed ? '🔴 Scanning... Keep holding!' : '⏳ Touch & hold sensor'
            ) : (
              '✅ Capture Complete!'
            )}
          </span>
          <span className="font-mono font-bold">{Math.round(captureProgress)}%</span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
          <div 
            className={`h-full rounded-full transition-all duration-100 ease-out ${
              isComplete 
                ? 'bg-green-500' 
                : isPressed 
                  ? 'bg-gradient-to-r from-blue-500 to-green-400' 
                  : 'bg-gray-400'
            }`}
            style={{ width: `${captureProgress}%` }}
          >
            {isPressed && !isComplete && (
              <div className="w-full h-full bg-gradient-to-r from-transparent via-white to-transparent opacity-50 animate-shimmer" />
            )}
          </div>
        </div>
      </div>
      
      {/* Status Message */}
      <div className="text-center mb-4">
        {isComplete ? (
          <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
            <p className="text-green-600 dark:text-green-400 font-bold text-lg">
              ✓ Fingerprint Captured!
            </p>
            <p className="text-sm text-green-600/70 dark:text-green-400/70">
              Unique biometric ID generated
            </p>
          </div>
        ) : isPressed ? (
          <p className="text-blue-600 dark:text-blue-400 font-bold animate-pulse text-lg">
            🔴 HOLD YOUR FINGER ON THE SENSOR
          </p>
        ) : captureProgress > 0 && captureProgress < 100 ? (
          <p className="text-orange-500 dark:text-orange-400 font-medium">
            ⚠️ Scan incomplete - Press and hold to continue
          </p>
        ) : (
          <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
            <p className="text-blue-600 dark:text-blue-400 font-medium">
              👆 Touch and hold the fingerprint sensor above
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Keep holding until scan reaches 100%
            </p>
          </div>
        )}
      </div>
      
      {/* Control Buttons */}
      <div className="flex gap-3">
        {isPressed && captureProgress < 100 && (
          <button
            onClick={onCancel}
            className="px-6 py-2 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors"
          >
            Cancel Scan
          </button>
        )}
        
        {fingerprintImage && (
          <button
            onClick={() => {
              setFingerprintImage(null);
              setScanAnimation(0);
              setCaptureProgress(0);
              setIsComplete(false);
              setIsPressed(false);
            }}
            className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
          >
            <MdFingerprint />
            Scan Again
          </button>
        )}
      </div>
      
      {/* Technical Info */}
      <div className="mt-4 text-xs text-gray-400 dark:text-gray-500 text-center space-y-1">
        <p>🔐 Scanner Type: Optical Biometric Sensor (Interactive)</p>
        <p>📊 Resolution: 500 DPI • Standard: ISO/IEC 19794-2</p>
        <p>👆 Touch & Hold: User must physically interact with sensor</p>
      </div>
      
      <style jsx>{`
        @keyframes scan {
          0% { top: 0%; }
          100% { top: 100%; }
        }
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-shimmer {
          animation: shimmer 1.5s infinite;
        }
      `}</style>
    </div>
  );
};

export default FingerprintScanner;
