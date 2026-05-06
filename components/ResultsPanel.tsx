import {
  InspectionResult,
  Defect,
  SEVERITY_COLORS,
  SEVERITY_LABELS,
  DEFECT_TYPE_LABELS,
} from "@/lib/types";
import {
  FileText,
  AlertTriangle,
  CheckCircle,
  ChevronRight,
  Download,
} from "lucide-react";

function StatCard({
  label,
  value,
  color,
  small,
}: {
  label: string;
  value: string;
  color: string;
  small?: boolean;
}) {
  return (
    <div className="p-3 rounded-xl bg-gray-900/50 border border-gray-800">
      <p className="text-[11px] text-gray-500 mb-1">{label}</p>
      <p
        className={`font-bold ${small ? "text-xs" : "text-lg"} truncate`}
        style={{ color }}
      >
        {value}
      </p>
    </div>
  );
}

export interface ResultsPanelProps {
  result: InspectionResult;
  hoveredDefect: number | null;
  setHoveredDefect: (id: number | null) => void;
  onExportReport?: () => void;
}

export function ResultsPanel({
  result,
  hoveredDefect,
  setHoveredDefect,
  onExportReport,
}: ResultsPanelProps) {
  return (
    <div className="space-y-4 animate-fade-in">
      {/* Summary Card */}
      <div className="glass rounded-2xl p-5">
        <h3 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
          <FileText className="w-4 h-4" />
          검사 요약
        </h3>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <StatCard
            label="신뢰도"
            value={`${result.confidenceScore}%`}
            color="#3b82f6"
          />
          <StatCard
            label="결함 수"
            value={result.defects.length.toString()}
            color={
              result.defects.length === 0
                ? "#22c55e"
                : result.defects.length <= 2
                  ? "#eab308"
                  : "#ef4444"
            }
          />
          <StatCard
            label="재질"
            value={result.materialType}
            color="#8b5cf6"
            small
          />
          <StatCard
            label="표면 상태"
            value={result.surfaceCondition}
            color="#06b6d4"
            small
          />
        </div>
        <p className="text-sm text-gray-300 leading-relaxed">{result.summary}</p>
        {onExportReport && (
          <button
            onClick={onExportReport}
            className="mt-3 w-full px-4 py-2 rounded-xl bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 text-sm transition-all flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            보고서 내보내기
          </button>
        )}
      </div>

      {/* Defect List */}
      {result.defects.length > 0 && (
        <div className="glass rounded-2xl p-5">
          <h3 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            결함 목록 ({result.defects.length}건)
          </h3>
          <div className="space-y-2">
            {result.defects.map((defect: Defect) => (
              <div
                key={defect.id}
                className={`p-3 rounded-xl border transition-all cursor-pointer ${
                  hoveredDefect === defect.id
                    ? "border-white/20 bg-white/5"
                    : "border-gray-800 bg-gray-900/50 hover:border-gray-700"
                }`}
                onMouseEnter={() => setHoveredDefect(defect.id)}
                onMouseLeave={() => setHoveredDefect(null)}
              >
                <div className="flex items-start gap-2">
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded mt-0.5 shrink-0"
                    style={{
                      backgroundColor: SEVERITY_COLORS[defect.severity],
                      color: "white",
                    }}
                  >
                    {SEVERITY_LABELS[defect.severity]}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white">
                      {DEFECT_TYPE_LABELS[defect.type]}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {defect.description}
                    </p>
                    <p className="text-[11px] text-gray-600 mt-1">
                      📍 {defect.location}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {result.recommendations.length > 0 && (
        <div className="glass rounded-2xl p-5">
          <h3 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            권장 조치
          </h3>
          <ul className="space-y-2">
            {result.recommendations.map((rec: string, i: number) => (
              <li
                key={i}
                className="text-sm text-gray-300 flex items-start gap-2"
              >
                <ChevronRight className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                {rec}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
