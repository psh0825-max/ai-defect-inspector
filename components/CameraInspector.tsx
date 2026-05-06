"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  InspectionResult,
  Defect,
  SEVERITY_COLORS,
  DEFECT_TYPE_LABELS,
  GRADE_CONFIG,
} from "@/lib/types";
import {
  Camera,
  CameraOff,
  FlipHorizontal,
  Play,
  Square,
  Loader2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { ResultsPanel } from "./ResultsPanel";

type Resolution = "hd" | "fullhd";
type InspectMode = "auto" | "manual";
type IntervalSec = 3 | 5 | 10;

const RESOLUTION_MAP: Record<Resolution, { width: number; height: number }> = {
  hd: { width: 1280, height: 720 },
  fullhd: { width: 1920, height: 1080 },
};

interface CameraInspectorProps {
  productType: string;
  setProductType: (v: string) => void;
  onAddToHistory: (
    imageSrc: string,
    result: InspectionResult,
    productType: string
  ) => void;
}

export default function CameraInspector({
  productType,
  setProductType,
  onAddToHistory,
}: CameraInspectorProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">(
    "environment"
  );
  const [resolution, setResolution] = useState<Resolution>("hd");
  const [mode, setMode] = useState<InspectMode>("manual");
  const [intervalSec, setIntervalSec] = useState<IntervalSec>(5);
  const [isRunning, setIsRunning] = useState(false);
  const [isInspecting, setIsInspecting] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [lastResult, setLastResult] = useState<InspectionResult | null>(null);
  const [hoveredDefect, setHoveredDefect] = useState<number | null>(null);
  const [totalInspections, setTotalInspections] = useState(0);
  const [totalDefects, setTotalDefects] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState<
    "idle" | "requesting" | "granted" | "denied"
  >("idle");

  const videoRef = useRef<HTMLVideoElement>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement>(null);

  // Refs to avoid stale closures inside timers
  const isRunningRef = useRef(false);
  const isInspectingRef = useRef(false);
  const intervalSecRef = useRef<IntervalSec>(5);
  intervalSecRef.current = intervalSec;
  const streamRef = useRef<MediaStream | null>(null);
  streamRef.current = stream;
  const productTypeRef = useRef(productType);
  productTypeRef.current = productType;

  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null
  );

  // Sync stream to video element
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearAutoTimers();
      isRunningRef.current = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearAutoTimers = () => {
    if (autoTimerRef.current) {
      clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  };

  // ── Camera management ──────────────────────────────────────────

  const startCameraStream = useCallback(
    async (facing: "user" | "environment", res: Resolution) => {
      setPermissionState("requesting");
      setError(null);
      try {
        const { width, height } = RESOLUTION_MAP[res];
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: facing,
            width: { ideal: width },
            height: { ideal: height },
          },
        });
        setStream(mediaStream);
        setPermissionState("granted");
      } catch (err: unknown) {
        setPermissionState("denied");
        const e = err as { name?: string; message?: string };
        if (
          e.name === "NotAllowedError" ||
          e.name === "PermissionDeniedError"
        ) {
          setError(
            "카메라 접근이 거부되었습니다. 브라우저 설정에서 카메라 권한을 허용한 후 다시 시도해주세요."
          );
        } else if (e.name === "NotFoundError") {
          setError(
            "카메라를 찾을 수 없습니다. 카메라가 연결되어 있는지 확인해주세요."
          );
        } else {
          setError(
            "카메라를 시작할 수 없습니다: " + (e.message || e.name || "알 수 없는 오류")
          );
        }
      }
    },
    []
  );

  const startCamera = useCallback(() => {
    startCameraStream(facingMode, resolution);
  }, [facingMode, resolution, startCameraStream]);

  const stopCamera = useCallback(() => {
    isRunningRef.current = false;
    setIsRunning(false);
    clearAutoTimers();
    setCountdown(0);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    setStream(null);
    setPermissionState("idle");
    setLastResult(null);
  }, []);

  const switchCamera = useCallback(async () => {
    const newFacing = facingMode === "user" ? "environment" : "user";
    setFacingMode(newFacing);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    setStream(null);
    await startCameraStream(newFacing, resolution);
  }, [facingMode, resolution, startCameraStream]);

  const changeResolution = useCallback(
    async (res: Resolution) => {
      setResolution(res);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        setStream(null);
        await startCameraStream(facingMode, res);
      }
    },
    [facingMode, startCameraStream]
  );

  // ── Inspection ─────────────────────────────────────────────────

  const captureFrame = (): string | null => {
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    if (!video || !canvas || video.videoWidth === 0) return null;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.9);
  };

  const runInspection = useCallback(async () => {
    if (isInspectingRef.current || !streamRef.current) return;
    const frameData = captureFrame();
    if (!frameData) return;

    isInspectingRef.current = true;
    setIsInspecting(true);
    setError(null);

    try {
      const res = await fetch("/api/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: frameData,
          productType: productTypeRef.current || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "검사 실패");
      }

      const data: InspectionResult = await res.json();
      setLastResult(data);
      setTotalInspections((n) => n + 1);
      setTotalDefects((n) => n + data.defects.length);
      onAddToHistory(
        frameData,
        data,
        productTypeRef.current || "카메라 검사"
      );
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e.message || "검사 중 오류가 발생했습니다");
    } finally {
      isInspectingRef.current = false;
      setIsInspecting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onAddToHistory]);

  // Keep ref current so auto timer always calls latest version
  const runInspectionRef = useRef(runInspection);
  useEffect(() => {
    runInspectionRef.current = runInspection;
  }, [runInspection]);

  // ── Auto mode ──────────────────────────────────────────────────

  const stopAutoMode = useCallback(() => {
    isRunningRef.current = false;
    setIsRunning(false);
    clearAutoTimers();
    setCountdown(0);
  }, []);

  // scheduleNextRef is reassigned every render so the recursive call
  // always sees the latest intervalSec and runInspectionRef.
  const scheduleNextRef = useRef<() => void>(() => {});
  scheduleNextRef.current = () => {
    if (!isRunningRef.current) return;
    clearAutoTimers();

    const secs = intervalSecRef.current;
    let remaining: number = secs;
    setCountdown(remaining);

    countdownIntervalRef.current = setInterval(() => {
      remaining = Math.max(0, remaining - 1);
      setCountdown(remaining);
      if (remaining === 0) {
        clearInterval(countdownIntervalRef.current!);
        countdownIntervalRef.current = null;
      }
    }, 1000);

    autoTimerRef.current = setTimeout(async () => {
      if (!isRunningRef.current) return;
      await runInspectionRef.current();
      scheduleNextRef.current();
    }, secs * 1000);
  };

  const startAutoMode = useCallback(() => {
    isRunningRef.current = true;
    setIsRunning(true);
    setError(null);
    scheduleNextRef.current();
  }, []);

  // ── Render ─────────────────────────────────────────────────────

  const hasCamera = permissionState === "granted" && stream !== null;

  return (
    <div className="space-y-6">
      {!hasCamera ? (
        <CameraIdleScreen
          permissionState={permissionState}
          error={error}
          onStartCamera={startCamera}
        />
      ) : (
        <div className={`grid gap-6 ${lastResult ? "lg:grid-cols-5" : ""}`}>
          {/* Left: camera feed + controls */}
          <div className={lastResult ? "lg:col-span-3" : ""}>
            <div className="space-y-4">
              {/* Camera feed */}
              <div className="relative rounded-2xl overflow-hidden bg-black border border-gray-800 min-h-[200px]">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-auto max-h-[65vh] object-contain block"
                />

                {/* Defect bounding box overlays */}
                {lastResult?.defects.map((defect: Defect) => (
                  <div
                    key={defect.id}
                    className={`defect-marker ${defect.severity} cursor-pointer`}
                    style={{
                      left: `${defect.boundingBox.x}%`,
                      top: `${defect.boundingBox.y}%`,
                      width: `${defect.boundingBox.width}%`,
                      height: `${defect.boundingBox.height}%`,
                      opacity:
                        hoveredDefect === null || hoveredDefect === defect.id
                          ? 1
                          : 0.3,
                    }}
                    onMouseEnter={() => setHoveredDefect(defect.id)}
                    onMouseLeave={() => setHoveredDefect(null)}
                  >
                    <span
                      className="absolute -top-6 left-0 text-[11px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap"
                      style={{
                        backgroundColor: SEVERITY_COLORS[defect.severity],
                        color: "white",
                      }}
                    >
                      #{defect.id} {DEFECT_TYPE_LABELS[defect.type]}
                    </span>
                  </div>
                ))}

                {/* Grade badge */}
                {lastResult && (
                  <div
                    className="absolute top-4 right-4 px-3 py-1.5 rounded-xl font-bold text-sm glass"
                    style={{
                      color: GRADE_CONFIG[lastResult.overallGrade].color,
                      borderColor: GRADE_CONFIG[lastResult.overallGrade].color,
                      borderWidth: 1,
                    }}
                  >
                    {GRADE_CONFIG[lastResult.overallGrade].icon}{" "}
                    {GRADE_CONFIG[lastResult.overallGrade].label}
                  </div>
                )}

                {/* REC indicator */}
                <div className="absolute top-4 left-4 flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-[11px] font-bold text-red-400 tracking-wider">
                    REC
                  </span>
                </div>

                {/* Countdown overlay (auto mode) */}
                {isRunning && countdown > 0 && !isInspecting && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full bg-black/70 backdrop-blur-sm border border-gray-700">
                    <div className="relative w-5 h-5 shrink-0">
                      <svg
                        className="w-5 h-5 -rotate-90"
                        viewBox="0 0 20 20"
                      >
                        <circle
                          cx="10"
                          cy="10"
                          r="8"
                          fill="none"
                          stroke="#374151"
                          strokeWidth="2"
                        />
                        <circle
                          cx="10"
                          cy="10"
                          r="8"
                          fill="none"
                          stroke="#22c55e"
                          strokeWidth="2"
                          strokeDasharray={`${2 * Math.PI * 8}`}
                          strokeDashoffset={`${
                            2 * Math.PI * 8 * (countdown / intervalSec)
                          }`}
                          className="transition-all duration-1000"
                        />
                      </svg>
                    </div>
                    <span className="text-xs text-gray-300 whitespace-nowrap">
                      다음 검사까지{" "}
                      <span className="text-green-400 font-bold">
                        {countdown}초
                      </span>
                    </span>
                  </div>
                )}

                {/* Inspecting overlay */}
                {isInspecting && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                    <div className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-black/60 border border-green-500/30">
                      <Loader2 className="w-5 h-5 text-green-400 animate-spin" />
                      <span className="text-sm text-green-300 font-medium">
                        AI 분석 중...
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Inspection counter */}
              <div className="flex items-center gap-4 text-sm px-1">
                <div className="flex items-center gap-1.5 text-gray-400">
                  <span className="text-white font-medium">
                    {totalInspections}
                  </span>
                  회 검사
                </div>
                <div className="w-px h-4 bg-gray-700" />
                <div className="flex items-center gap-1.5 text-gray-400">
                  <span
                    className={`font-medium ${
                      totalDefects > 0 ? "text-red-400" : "text-green-400"
                    }`}
                  >
                    {totalDefects}
                  </span>
                  건 결함 발견
                </div>
              </div>

              {/* Controls panel */}
              <div className="glass rounded-2xl p-4 space-y-3">
                {/* Row 1: camera management + resolution */}
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={stopCamera}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/15 text-red-400 hover:bg-red-500/25 text-sm transition-all"
                  >
                    <CameraOff className="w-4 h-4" />
                    종료
                  </button>
                  <button
                    onClick={switchCamera}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-800 text-gray-300 hover:bg-gray-700 text-sm transition-all"
                  >
                    <FlipHorizontal className="w-4 h-4" />
                    {facingMode === "user" ? "후면" : "전면"} 전환
                  </button>
                  <div className="flex rounded-xl overflow-hidden border border-gray-700 ml-auto">
                    {(["hd", "fullhd"] as Resolution[]).map((res) => (
                      <button
                        key={res}
                        onClick={() => changeResolution(res)}
                        className={`px-3 py-2 text-xs font-medium transition-all ${
                          resolution === res
                            ? "bg-green-500/20 text-green-400"
                            : "text-gray-500 hover:text-gray-300"
                        }`}
                      >
                        {res === "hd" ? "HD" : "FHD"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Row 2: product type */}
                <input
                  type="text"
                  value={productType}
                  onChange={(e) => setProductType(e.target.value)}
                  placeholder="제품 유형 (예: 렌즈, PCB, 금속 부품)"
                  className="w-full px-4 py-2.5 rounded-xl bg-gray-900 border border-gray-800 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-green-500/50"
                />

                {/* Row 3: mode toggle + interval */}
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex rounded-xl overflow-hidden border border-gray-700">
                    <button
                      onClick={() => {
                        setMode("manual");
                        stopAutoMode();
                      }}
                      className={`px-4 py-2 text-xs font-medium transition-all ${
                        mode === "manual"
                          ? "bg-blue-500/20 text-blue-400"
                          : "text-gray-500 hover:text-gray-300"
                      }`}
                    >
                      수동
                    </button>
                    <button
                      onClick={() => setMode("auto")}
                      className={`px-4 py-2 text-xs font-medium transition-all ${
                        mode === "auto"
                          ? "bg-green-500/20 text-green-400"
                          : "text-gray-500 hover:text-gray-300"
                      }`}
                    >
                      자동
                    </button>
                  </div>

                  {mode === "auto" && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">간격:</span>
                      <div className="flex rounded-xl overflow-hidden border border-gray-700">
                        {([3, 5, 10] as IntervalSec[]).map((sec) => (
                          <button
                            key={sec}
                            onClick={() => setIntervalSec(sec)}
                            className={`px-3 py-2 text-xs font-medium transition-all ${
                              intervalSec === sec
                                ? "bg-green-500/20 text-green-400"
                                : "text-gray-500 hover:text-gray-300"
                            }`}
                          >
                            {sec}초
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Row 4: action button */}
                <div>
                  {mode === "manual" ? (
                    <button
                      onClick={runInspection}
                      disabled={isInspecting}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 text-white font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isInspecting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          분석 중...
                        </>
                      ) : (
                        <>
                          <Camera className="w-4 h-4" />
                          지금 검사
                        </>
                      )}
                    </button>
                  ) : !isRunning ? (
                    <button
                      onClick={startAutoMode}
                      disabled={isInspecting}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 text-white font-medium text-sm transition-all disabled:opacity-50"
                    >
                      <Play className="w-4 h-4" />
                      자동 검사 시작
                    </button>
                  ) : (
                    <button
                      onClick={stopAutoMode}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600/80 hover:bg-red-600 text-white font-medium text-sm transition-all"
                    >
                      <Square className="w-4 h-4" />
                      자동 검사 중지
                    </button>
                  )}
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start gap-2 animate-fade-in">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  {error}
                </div>
              )}
            </div>
          </div>

          {/* Right: results panel */}
          {lastResult && (
            <div className="lg:col-span-2">
              <ResultsPanel
                result={lastResult}
                hoveredDefect={hoveredDefect}
                setHoveredDefect={setHoveredDefect}
              />
            </div>
          )}
        </div>
      )}

      {/* Hidden canvas for frame capture */}
      <canvas ref={captureCanvasRef} className="hidden" />
    </div>
  );
}

/* ──────── Camera idle / permission screen ──────── */
function CameraIdleScreen({
  permissionState,
  error,
  onStartCamera,
}: {
  permissionState: "idle" | "requesting" | "granted" | "denied";
  error: string | null;
  onStartCamera: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] rounded-2xl border border-dashed border-gray-700 bg-gray-900/30 text-center p-10 space-y-5">
      <div className="w-20 h-20 rounded-2xl bg-gray-800 flex items-center justify-center">
        <Camera className="w-9 h-9 text-gray-500" />
      </div>

      {permissionState === "denied" ? (
        <>
          <div>
            <p className="text-white font-medium mb-2">카메라 권한 필요</p>
            <p className="text-sm text-gray-500 max-w-sm leading-relaxed">
              {error}
            </p>
          </div>
          <button
            onClick={onStartCamera}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gray-700 hover:bg-gray-600 text-white text-sm font-medium transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            다시 시도
          </button>
        </>
      ) : (
        <>
          <div>
            <p className="text-white font-medium mb-2">실시간 카메라 검사</p>
            <p className="text-sm text-gray-500 max-w-sm leading-relaxed">
              카메라를 시작하면 실시간으로 제품 결함을 감지합니다. 수동 또는
              자동 모드로 AI 검사를 실행할 수 있습니다.
            </p>
          </div>
          <button
            onClick={onStartCamera}
            disabled={permissionState === "requesting"}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-green-600 hover:bg-green-500 text-white font-medium text-sm transition-all disabled:opacity-50"
          >
            {permissionState === "requesting" ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                권한 요청 중...
              </>
            ) : (
              <>
                <Camera className="w-4 h-4" />
                카메라 시작
              </>
            )}
          </button>
        </>
      )}
    </div>
  );
}
