import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  CameraOff, 
  Play, 
  Square, 
  ShieldCheck, 
  ShieldAlert, 
  UserX, 
  AlertTriangle,
  Upload,
  RefreshCw,
  Cpu,
  Eye,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { api } from '../services/api';
import GateControlWidget from '../components/GateControlWidget';

export default function LiveMonitorPage() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const streamRef = useRef(null);
  
  const [isStreaming, setIsStreaming] = useState(false);
  const [isScanning, setIsScanning] = useState(true);
  const [cameraError, setCameraError] = useState(null);
  const [scanIntervalMs, setScanIntervalMs] = useState(800);
  const [lastAnalysis, setLastAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statsCount, setStatsCount] = useState(0);
  const [uploadedImageSrc, setUploadedImageSrc] = useState(null);

  // Stop camera tracks cleanly
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  };

  // Start Camera Stream
  const startCamera = async () => {
    setCameraError(null);
    setUploadedImageSrc(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera API unavailable in this browser context. Webcam access works on http://localhost ' +
        'or https:// origins. You can upload an image or test snapshot below.'
      );
      setIsStreaming(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch (e) {
          console.warn('Video play interrupted:', e);
        }
        setIsStreaming(true);
      }
    } catch (err) {
      console.warn('Camera access error:', err);
      const reason =
        err?.name === 'NotFoundError' ? 'No webcam was found on this device.' :
        err?.name === 'NotAllowedError' ? 'Camera permission was denied in the browser.' :
        'Camera access denied or unavailable.';
      setCameraError(`${reason} You can upload an image or test snapshot below.`);
      stopCamera();
    }
  };

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  // Frame Capture and Send to Backend
  const captureAndAnalyze = async () => {
    if (!videoRef.current || !canvasRef.current || isAnalyzing || !isScanning) return;
    const video = videoRef.current;
    
    // Check that video has valid dimensions and readable frame data (readyState >= 2)
    if (!video.videoWidth || !video.videoHeight || video.readyState < 2) return;

    try {
      setIsAnalyzing(true);
      const canvas = canvasRef.current;
      const w = video.videoWidth;
      const h = video.videoHeight;
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, w, h);
      const base64Data = canvas.toDataURL('image/jpeg', 0.85);

      const res = await api.analyzeFrame(base64Data);
      setLastAnalysis(res);
      setStatsCount((prev) => prev + 1);

      // Draw bounding boxes on the overlay canvas with readable text
      drawOverlay(res.faces, w, h, true);
    } catch (err) {
      console.error('Frame analysis failed:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Draw Bounding Boxes and Labels (isMirrored: whether the video is flipped)
  const drawOverlay = (faces, width, height, isMirrored = false) => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    overlay.width = width;
    overlay.height = height;
    const ctx = overlay.getContext('2d');
    ctx.clearRect(0, 0, width, height);

    if (!faces || faces.length === 0) return;

    faces.forEach((face) => {
      const [rawX, y, w, h] = face.bbox;
      // If video is mirrored horizontally, mirror the x-coordinate so bounding box matches mirrored video,
      // while keeping label text rendered normally from left-to-right!
      const x = isMirrored ? width - (rawX + w) : rawX;

      let color = '#f59e0b'; // unknown
      if (face.status === 'AUTHORIZED') color = '#10b981'; // emerald
      if (face.status === 'UNAUTHORIZED') color = '#f43f5e'; // rose

      // Draw Box
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);

      // Draw corner accents
      const cornerLen = Math.min(15, w / 4);
      ctx.lineWidth = 4;
      // Top-left
      ctx.beginPath();
      ctx.moveTo(x, y + cornerLen);
      ctx.lineTo(x, y);
      ctx.lineTo(x + cornerLen, y);
      ctx.stroke();

      // Top-right
      ctx.beginPath();
      ctx.moveTo(x + w - cornerLen, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + cornerLen);
      ctx.stroke();

      // Bottom-left
      ctx.beginPath();
      ctx.moveTo(x, y + h - cornerLen);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + cornerLen, y + h);
      ctx.stroke();

      // Bottom-right
      ctx.beginPath();
      ctx.moveTo(x + w - cornerLen, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w, y + h - cornerLen);
      ctx.stroke();

      // Label background
      const label = `${face.name} (${Math.round((face.similarity_score || 0) * 100)}%)`;
      ctx.font = 'bold 12px Inter, sans-serif';
      const textWidth = ctx.measureText(label).width;
      ctx.fillStyle = color;
      ctx.fillRect(x, Math.max(0, y - 24), textWidth + 12, 22);

      // Label text (always readable left to right)
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, x + 6, Math.max(15, y - 8));

      // Liveness tag below
      if (face.liveness_reason) {
        const liveTag = face.is_live ? '✓ Live Face' : '⚠ Spoof Suspected';
        ctx.fillStyle = face.is_live ? 'rgba(16, 185, 129, 0.9)' : 'rgba(244, 63, 94, 0.9)';
        ctx.fillRect(x, y + h + 4, 115, 18);
        ctx.fillStyle = '#ffffff';
        ctx.font = '10px monospace';
        ctx.fillText(liveTag, x + 4, y + h + 17);
      }
    });
  };

  // Continuous Scanning Timer
  useEffect(() => {
    let timer;
    if (isStreaming && isScanning) {
      timer = setInterval(captureAndAnalyze, scanIntervalMs);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isStreaming, isScanning, scanIntervalMs, isAnalyzing]);

  // Handle Snapshot File Upload Simulation
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      const base64Data = evt.target.result;
      stopCamera();
      setUploadedImageSrc(base64Data);

      try {
        setIsAnalyzing(true);
        const res = await api.analyzeFrame(base64Data);
        setLastAnalysis(res);
        setStatsCount((prev) => prev + 1);

        // Render bounding boxes on non-mirrored uploaded image
        const img = new Image();
        img.onload = () => {
          drawOverlay(res.faces, img.width, img.height, false);
        };
        img.src = base64Data;
      } catch (err) {
        alert(`Analysis error: ${err.message}`);
      } finally {
        setIsAnalyzing(false);
      }
    };
    reader.readAsDataURL(file);
    // Reset file input value so re-selecting same file triggers onChange
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 flex items-center space-x-2">
            <span>Perimeter Optical Scanner</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
              YuNet + SFace + Anti-Spoof
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">Live neural face detection, embedding verification, and automatic gate trigger</p>
        </div>

        {/* Scan & Camera Controls */}
        <div className="flex items-center space-x-2">
          {isStreaming ? (
            <button
              onClick={() => setIsScanning(!isScanning)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${
                isScanning
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isScanning ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isScanning ? 'Pause AI Scan' : 'Resume Scan'}</span>
            </button>
          ) : (
            <button
              onClick={startCamera}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold uppercase tracking-wider transition shadow-md shadow-emerald-600/20"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Enable Camera</span>
            </button>
          )}

          <label className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-semibold cursor-pointer transition">
            <Upload className="h-3.5 w-3.5" />
            <span>Upload Test Frame</span>
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>

      {cameraError && (
        <div className="p-3 bg-amber-500/15 border border-amber-500/30 text-amber-300 rounded-lg text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{cameraError}</span>
          </div>
          <button
            onClick={startCamera}
            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded text-[11px] font-semibold"
          >
            Retry Camera
          </button>
        </div>
      )}

      {/* Main Grid: Video Stream on Left, Gate + Detections on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Live Video Feed */}
        <div className="lg:col-span-2 space-y-4">
          <div className="security-panel p-4 relative">
            {/* Video Viewport Container */}
            <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-slate-800 flex items-center justify-center radar-sweep">
              {/* Actual Video (mirrored for user-friendly webcam viewpoint) */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover transform -scale-x-100 ${isStreaming ? 'block' : 'hidden'}`}
              />

              {/* Uploaded Snapshot Preview (when webcam is inactive) */}
              {uploadedImageSrc && !isStreaming && (
                <img
                  src={uploadedImageSrc}
                  alt="Uploaded test frame"
                  className="w-full h-full object-contain bg-black"
                />
              )}

              {/* Bounding Box Canvas Overlay (not scaled so labels stay readable) */}
              <canvas
                ref={overlayRef}
                className="absolute inset-0 w-full h-full pointer-events-none z-10"
              />

              {/* Offscreen frame capture canvas */}
              <canvas ref={canvasRef} className="hidden" />

              {/* Camera Offline Placeholder */}
              {!isStreaming && !uploadedImageSrc && (
                <div className="text-center p-8 z-20">
                  <div className="h-16 w-16 mx-auto rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-600 mb-3">
                    <CameraOff className="h-8 w-8" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-300">Camera Feed Inactive</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm">
                    Connect your webcam or click "Upload Test Frame" to test facial recognition.
                  </p>
                  <button
                    onClick={startCamera}
                    className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-md transition"
                  >
                    Activate Webcam
                  </button>
                </div>
              )}

              {/* Live HUD Badges */}
              <div className="absolute top-3 left-3 z-20 flex items-center space-x-2">
                <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-black/75 backdrop-blur-md border border-slate-800 text-[11px] font-mono">
                  <div className={`h-2 w-2 rounded-full ${isStreaming ? 'bg-emerald-400 animate-ping' : uploadedImageSrc ? 'bg-cyan-400' : 'bg-rose-500'}`} />
                  <span className="text-slate-200">
                    {isStreaming ? 'OPTICAL FEED LIVE' : uploadedImageSrc ? 'STATIC SNAPSHOT' : 'FEED OFFLINE'}
                  </span>
                </div>
                {isAnalyzing && (
                  <div className="px-2 py-1 rounded bg-black/75 backdrop-blur-md border border-slate-800 text-[10px] font-mono text-emerald-400 flex items-center space-x-1">
                    <Cpu className="h-3 w-3 animate-spin" />
                    <span>INFERENCING...</span>
                  </div>
                )}
              </div>

              {/* Bottom Telemetry HUD */}
              <div className="absolute bottom-3 left-3 right-3 z-20 flex justify-between items-center text-[11px] font-mono text-slate-400 bg-black/75 backdrop-blur-md px-3 py-1.5 rounded border border-slate-800">
                <div className="flex items-center space-x-3">
                  <span>FRAMES EVALUATED: <strong className="text-slate-200">{statsCount}</strong></span>
                  <span>FACES DETECTED: <strong className="text-slate-200">{lastAnalysis?.faces?.length || 0}</strong></span>
                </div>
                <div>
                  AI CYCLE: <strong className="text-emerald-400">{scanIntervalMs}ms</strong>
                </div>
              </div>
            </div>

            {/* Sub-controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
              <div className="flex items-center space-x-2">
                <span>Scan Rate:</span>
                {[500, 800, 1200].map((rate) => (
                  <button
                    key={rate}
                    onClick={() => setScanIntervalMs(rate)}
                    className={`px-2 py-0.5 rounded font-mono ${
                      scanIntervalMs === rate
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        : 'bg-slate-900 border border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {rate}ms
                  </button>
                ))}
              </div>
              <div className="text-[11px] font-mono text-slate-500">
                Resolution: 640x480 • YuNet ONNX • SFace 128-D
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Gate Interlock & Detected Faces Roster */}
        <div className="space-y-6">
          <GateControlWidget />

          {/* Detections in Current Frame */}
          <div className="security-panel p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center justify-between">
              <span>Current Frame Inferences</span>
              <span className="font-mono text-[10px] text-slate-500">
                {lastAnalysis?.faces?.length || 0} Detected
              </span>
            </h3>

            {(!lastAnalysis?.faces || lastAnalysis.faces.length === 0) ? (
              <div className="text-center py-8 text-xs text-slate-500">
                No subjects detected in camera viewpoint.
              </div>
            ) : (
              <div className="space-y-3">
                {lastAnalysis.faces.map((face, idx) => {
                  const isAuth = face.status === 'AUTHORIZED';
                  const isRevoked = face.status === 'UNAUTHORIZED';
                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg border backdrop-blur-sm ${
                        isAuth
                          ? 'bg-emerald-950/20 border-emerald-500/30'
                          : isRevoked
                          ? 'bg-rose-950/20 border-rose-500/30'
                          : 'bg-amber-950/20 border-amber-500/30'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center space-x-1.5">
                            {isAuth ? (
                              <ShieldCheck className="h-4 w-4 text-emerald-400" />
                            ) : isRevoked ? (
                              <ShieldAlert className="h-4 w-4 text-rose-400" />
                            ) : (
                              <UserX className="h-4 w-4 text-amber-400" />
                            )}
                            <span className="text-xs font-bold text-slate-100">{face.name}</span>
                          </div>
                          <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                            Confidence: {Math.round((face.confidence || 0) * 100)}% • Match: {Math.round((face.similarity_score || 0) * 100)}%
                          </p>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                            isAuth
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : isRevoked
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          {face.status}
                        </span>
                      </div>

                      <div className="mt-2 pt-2 border-t border-slate-800/80 flex justify-between items-center text-[10px] font-mono">
                        <span className="text-slate-400">Anti-Spoofing Check:</span>
                        <span className={face.is_live ? 'text-emerald-400' : 'text-rose-400'}>
                          {face.is_live ? 'PASSED (Real Human)' : 'FAILED (Spoof Risk)'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
