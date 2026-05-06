"use client";

import { useState, useCallback, useRef } from "react";
import {
  InspectionResult,
  InspectionHistory,
  GRADE_CONFIG,
  SEVERITY_COLORS,
  DEFECT_TYPE_LABELS,
  Defect,
} from "@/lib/types";
import {
  Upload,
  Search,
  FileText,
  History,
  Zap,
  Shield,
  Eye,
  AlertTriangle,
  Loader2,
  Download,
  RotateCcw,
  Microscope,
  Video,
} from "lucide-react";
import { ResultsPanel } from "@/components/ResultsPanel";
import CameraInspector from "@/components/CameraInspector";

type Tab = "inspect" | "history";
type InspectSubTab = "upload" | "camera";

export default function HomePage() {
  const [tab, setTab] = useState<Tab>("inspect");
  const [inspectSubTab, setInspectSubTab] = useState<InspectSubTab>("upload");
  const [image, setImage] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [productType, setProductType] = useState("");
  const [isInspecting, setIsInspecting] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [result, setResult] = useState<InspectionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<InspectionHistory[]>([]);
  const [hoveredDefect, setHoveredDefect] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  const addToHistory = useCallback(
    (imageSrc: string, inspResult: InspectionResult, prodType: string) => {
      setHistory((prev) =>
        [
          {
            id: Date.now().toString(),
            timestamp: new Date(),
            imageSrc,
            productType: prodType || "미지정",
            result: inspResult,
          },
          ...prev,
        ].slice(0, 20)
      );
    },
    []
  );

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("이미지 파일만 지원합니다");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError("파일 크기는 20MB 이하여야 합니다");
      return;
    }

    setError(null);
    setResult(null);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      setImage(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleInspect = async () => {
    if (!image) return;
    setIsInspecting(true);
    setError(null);
    setResult(null);
    setScanProgress(0);

    // Simulate scan progress
    const interval = setInterval(() => {
      setScanProgress((p) => {
        if (p >= 95) {
          clearInterval(interval);
          return 95;
        }
        return p + Math.random() * 15;
      });
    }, 200);

    try {
      const res = await fetch("/api/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, productType: productType || undefined }),
      });

      clearInterval(interval);
      setScanProgress(100);

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "검사 실패");
      }

      const data: InspectionResult = await res.json();
      setResult(data);
      addToHistory(image, data, productType || "미지정");
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e.message || "검사 중 오류가 발생했습니다");
    } finally {
      setIsInspecting(false);
      setTimeout(() => setScanProgress(0), 500);
    }
  };

  const handleReset = () => {
    setImage(null);
    setResult(null);
    setError(null);
    setFileName("");
    setProductType("");
    setScanProgress(0);
  };

  const exportReport = () => {
    if (!result) return;
    const report = {
      inspectionDate: new Date().toISOString(),
      productType: productType || "미지정",
      ...result,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inspection-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-blue-500 flex items-center justify-center">
              <Microscope className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold gradient-text">
                AI Defect Inspector
              </h1>
              <p className="text-[11px] text-gray-500">
                LightOn+ Lab — AI 품질 검사 시스템
              </p>
            </div>
          </div>

          <nav className="flex gap-1">
            <button
              onClick={() => setTab("inspect")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                tab === "inspect"
                  ? "bg-green-500/15 text-green-400"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Search className="w-4 h-4 inline mr-1.5 -mt-0.5" />
              검사
            </button>
            <button
              onClick={() => setTab("history")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                tab === "history"
                  ? "bg-green-500/15 text-green-400"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <History className="w-4 h-4 inline mr-1.5 -mt-0.5" />
              기록
              {history.length > 0 && (
                <span className="ml-1.5 text-xs bg-gray-700 px-1.5 py-0.5 rounded-full">
                  {history.length}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {tab === "inspect" ? (
          <div>
            {/* Sub-tabs: Upload / Camera */}
            <div className="flex gap-1 mb-6 p-1 bg-gray-900/60 border border-gray-800 rounded-xl w-fit">
              <button
                onClick={() => setInspectSubTab("upload")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  inspectSubTab === "upload"
                    ? "bg-green-500/15 text-green-400"
                    : "text-gray-500 hover:text-gray-300"
                }`}
              >
                <Upload className="w-4 h-4" />
                이미지 업로드
              </button>
              <button
                onClick={() => setInspectSubTab("camera")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  inspectSubTab === "camera"
                    ? "bg-green-500/15 text-green-400"
                    : "text-gray-500 hover:text-gray-300"
                }`}
              >
                <Video className="w-4 h-4" />
                실시간 카메라
              </button>
            </div>

            {inspectSubTab === "upload" ? (
              <InspectView
                image={image}
                fileName={fileName}
                productType={productType}
                setProductType={setProductType}
                isInspecting={isInspecting}
                scanProgress={scanProgress}
                result={result}
                error={error}
                hoveredDefect={hoveredDefect}
                setHoveredDefect={setHoveredDefect}
                isDragging={isDragging}
                setIsDragging={setIsDragging}
                fileRef={fileRef}
                imageContainerRef={imageContainerRef}
                handleFile={handleFile}
                handleDrop={handleDrop}
                handleInspect={handleInspect}
                handleReset={handleReset}
                exportReport={exportReport}
              />
            ) : (
              <CameraInspector
                productType={productType}
                setProductType={setProductType}
                onAddToHistory={addToHistory}
              />
            )}
          </div>
        ) : (
          <HistoryView history={history} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800/50 mt-12 py-6 text-center text-xs text-gray-600">
        <p>© 2026 LightOn+ Lab. AI 기반 품질 검사 시스템.</p>
        <p className="mt-1">Powered by GPT-4o Vision</p>
      </footer>
    </div>
  );
}

/* ──────── Inspect View ──────── */
interface InspectViewProps {
  image: string | null;
  fileName: string;
  productType: string;
  setProductType: (v: string) => void;
  isInspecting: boolean;
  scanProgress: number;
  result: InspectionResult | null;
  error: string | null;
  hoveredDefect: number | null;
  setHoveredDefect: (v: number | null) => void;
  isDragging: boolean;
  setIsDragging: (v: boolean) => void;
  fileRef: React.RefObject<HTMLInputElement>;
  imageContainerRef: React.RefObject<HTMLDivElement>;
  handleFile: (file: File) => void;
  handleDrop: (e: React.DragEvent) => void;
  handleInspect: () => void;
  handleReset: () => void;
  exportReport: () => void;
}

function InspectView({
  image,
  fileName,
  productType,
  setProductType,
  isInspecting,
  scanProgress,
  result,
  error,
  hoveredDefect,
  setHoveredDefect,
  isDragging,
  setIsDragging,
  fileRef,
  imageContainerRef,
  handleFile,
  handleDrop,
  handleInspect,
  handleReset,
  exportReport,
}: InspectViewProps) {
  return (
    <div className="space-y-6">
      {/* Hero Banner (shown when no image) */}
      {!image && (
        <div className="text-center py-8 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 text-green-400 text-sm mb-4">
            <Zap className="w-4 h-4" />
            AI 기반 실시간 결함 감지
          </div>
          <h2 className="text-3xl font-bold mb-3">
            제품 이미지를 올리면
            <br />
            <span className="gradient-text">AI가 결함을 찾아드립니다</span>
          </h2>
          <p className="text-gray-400 max-w-lg mx-auto">
            스크래치, 균열, 오염, 변형 등 다양한 결함을 자동으로 감지하고
            위치와 심각도를 분석합니다.
          </p>
          <div className="flex justify-center gap-6 mt-6 text-sm text-gray-500">
            <span className="flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-green-500" /> 고해상도 분석
            </span>
            <span className="flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-blue-500" /> 위치 표시
            </span>
            <span className="flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-purple-500" /> 보고서 생성
            </span>
          </div>
        </div>
      )}

      <div className={`grid gap-6 ${result ? "lg:grid-cols-5" : ""}`}>
        {/* Left: Image area */}
        <div className={result ? "lg:col-span-3" : ""}>
          {!image ? (
            /* Drop Zone */
            <div
              className={`drop-zone ${isDragging ? "active" : ""} rounded-2xl p-12 text-center cursor-pointer transition-all hover:border-gray-600`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
            >
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
              <div className="w-16 h-16 rounded-2xl bg-gray-800 flex items-center justify-center mx-auto mb-4">
                <Upload className="w-7 h-7 text-gray-400" />
              </div>
              <p className="text-white font-medium mb-1">
                이미지를 드래그하거나 클릭하세요
              </p>
              <p className="text-sm text-gray-500">
                JPG, PNG, WebP — 최대 20MB
              </p>
            </div>
          ) : (
            /* Image with defect overlays */
            <div className="space-y-4">
              <div
                ref={imageContainerRef}
                className="relative rounded-2xl overflow-hidden bg-gray-900 border border-gray-800"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image}
                  alt="Inspection target"
                  className="w-full h-auto"
                />

                {/* Scan line animation */}
                {isInspecting && (
                  <div className="absolute inset-0">
                    <div className="scan-line absolute left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-green-400 to-transparent" />
                    <div className="absolute inset-0 bg-green-500/5 animate-pulse" />
                  </div>
                )}

                {/* Defect bounding boxes */}
                {result?.defects.map((defect: Defect) => (
                  <div
                    key={defect.id}
                    className={`defect-marker ${defect.severity} cursor-pointer`}
                    style={{
                      left: `${defect.boundingBox.x}%`,
                      top: `${defect.boundingBox.y}%`,
                      width: `${defect.boundingBox.width}%`,
                      height: `${defect.boundingBox.height}%`,
                      opacity: hoveredDefect === null || hoveredDefect === defect.id ? 1 : 0.3,
                    }}
                    onMouseEnter={() => setHoveredDefect(defect.id)}
                    onMouseLeave={() => setHoveredDefect(null)}
                  >
                    <span
                      className="absolute -top-6 left-0 text-[11px] font-bold px-1.5 py-0.5 rounded"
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
                {result && (
                  <div
                    className="absolute top-4 right-4 px-4 py-2 rounded-xl font-bold text-lg glass"
                    style={{
                      color: GRADE_CONFIG[result.overallGrade].color,
                      borderColor: GRADE_CONFIG[result.overallGrade].color,
                      borderWidth: 1,
                    }}
                  >
                    {GRADE_CONFIG[result.overallGrade].icon}{" "}
                    {GRADE_CONFIG[result.overallGrade].label}
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="flex gap-3">
                <div className="flex-1">
                  <input
                    type="text"
                    value={productType}
                    onChange={(e) => setProductType(e.target.value)}
                    placeholder="제품 유형 (예: 렌즈, PCB, 금속 부품)"
                    className="w-full px-4 py-2.5 rounded-xl bg-gray-900 border border-gray-800 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-green-500/50"
                  />
                </div>
                {!result ? (
                  <button
                    onClick={handleInspect}
                    disabled={isInspecting}
                    className="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 text-white font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {isInspecting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        분석 중... {Math.round(scanProgress)}%
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        검사 시작
                      </>
                    )}
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={exportReport}
                      className="px-4 py-2.5 rounded-xl bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 text-sm transition-all flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      보고서
                    </button>
                    <button
                      onClick={handleReset}
                      className="px-4 py-2.5 rounded-xl bg-gray-800 text-gray-300 hover:bg-gray-700 text-sm transition-all flex items-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      새 검사
                    </button>
                  </div>
                )}
              </div>

              {/* File info */}
              <p className="text-xs text-gray-600">📁 {fileName}</p>
            </div>
          )}

          {/* Error display */}
          {error && (
            <div className="mt-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start gap-2 animate-fade-in">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              {error}
            </div>
          )}
        </div>

        {/* Right: Results panel */}
        {result && (
          <div className="lg:col-span-2">
            <ResultsPanel
              result={result}
              hoveredDefect={hoveredDefect}
              setHoveredDefect={setHoveredDefect}
            />
          </div>
        )}
      </div>

      {/* Feature Cards (shown when no result) */}
      {!result && image && !isInspecting && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          <FeatureCard
            icon={<Eye className="w-5 h-5" />}
            title="결함 위치 시각화"
            desc="발견된 결함의 정확한 위치를 바운딩 박스로 표시합니다"
          />
          <FeatureCard
            icon={<AlertTriangle className="w-5 h-5" />}
            title="심각도 분류"
            desc="Critical / Major / Minor 3단계로 결함 심각도를 분류합니다"
          />
          <FeatureCard
            icon={<Download className="w-5 h-5" />}
            title="검사 보고서"
            desc="상세 검사 결과를 JSON 보고서로 다운로드할 수 있습니다"
          />
        </div>
      )}
    </div>
  );
}

/* ──────── History View ──────── */
function HistoryView({ history }: { history: InspectionHistory[] }) {
  if (history.length === 0) {
    return (
      <div className="text-center py-16">
        <History className="w-12 h-12 text-gray-700 mx-auto mb-4" />
        <p className="text-gray-500">검사 기록이 없습니다</p>
        <p className="text-xs text-gray-600 mt-1">
          이미지를 업로드하고 검사를 실행하면 기록이 저장됩니다
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-white flex items-center gap-2">
        <History className="w-5 h-5 text-green-400" />
        검사 기록
      </h2>
      <div className="grid gap-3">
        {history.map((item) => (
          <div
            key={item.id}
            className="glass rounded-xl p-4 flex items-center gap-4"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageSrc}
              alt=""
              className="w-16 h-16 rounded-lg object-cover shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span
                  className="text-sm font-bold"
                  style={{
                    color: GRADE_CONFIG[item.result.overallGrade].color,
                  }}
                >
                  {GRADE_CONFIG[item.result.overallGrade].icon}{" "}
                  {GRADE_CONFIG[item.result.overallGrade].label}
                </span>
                <span className="text-xs text-gray-500">
                  {item.productType}
                </span>
              </div>
              <p className="text-xs text-gray-400 truncate">
                {item.result.summary}
              </p>
              <p className="text-[11px] text-gray-600 mt-1">
                결함 {item.result.defects.length}건 · 신뢰도{" "}
                {item.result.confidenceScore}% ·{" "}
                {new Date(item.timestamp).toLocaleString("ko-KR")}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ──────── Sub-components ──────── */
function FeatureCard({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="glass rounded-xl p-4 text-center">
      <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center mx-auto mb-3 text-green-400">
        {icon}
      </div>
      <h4 className="text-sm font-medium text-white mb-1">{title}</h4>
      <p className="text-xs text-gray-500">{desc}</p>
    </div>
  );
}
