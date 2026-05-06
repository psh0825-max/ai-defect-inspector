export type DefectType =
  | "scratch"
  | "crack"
  | "contamination"
  | "deformation"
  | "discoloration"
  | "chip"
  | "dent"
  | "bubble"
  | "foreign_particle"
  | "other";

export type Severity = "critical" | "major" | "minor";
export type Grade = "PASS" | "FAIL" | "WARNING";

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Defect {
  id: number;
  type: DefectType;
  severity: Severity;
  description: string;
  location: string;
  boundingBox: BoundingBox;
}

export interface InspectionResult {
  overallGrade: Grade;
  confidenceScore: number;
  summary: string;
  defects: Defect[];
  recommendations: string[];
  materialType: string;
  surfaceCondition: string;
}

export interface InspectionHistory {
  id: string;
  timestamp: Date;
  imageSrc: string;
  productType: string;
  result: InspectionResult;
}

export const DEFECT_TYPE_LABELS: Record<DefectType, string> = {
  scratch: "스크래치",
  crack: "균열",
  contamination: "오염",
  deformation: "변형",
  discoloration: "변색",
  chip: "칩핑",
  dent: "찌그러짐",
  bubble: "기포",
  foreign_particle: "이물질",
  other: "기타",
};

export const SEVERITY_LABELS: Record<Severity, string> = {
  critical: "심각",
  major: "주요",
  minor: "경미",
};

export const SEVERITY_COLORS: Record<Severity, string> = {
  critical: "#ef4444",
  major: "#f97316",
  minor: "#eab308",
};

export const GRADE_CONFIG: Record<
  Grade,
  { label: string; color: string; bg: string; icon: string }
> = {
  PASS: {
    label: "합격",
    color: "#22c55e",
    bg: "rgba(34, 197, 94, 0.1)",
    icon: "✅",
  },
  WARNING: {
    label: "경고",
    color: "#eab308",
    bg: "rgba(234, 179, 8, 0.1)",
    icon: "⚠️",
  },
  FAIL: {
    label: "불합격",
    color: "#ef4444",
    bg: "rgba(239, 68, 68, 0.1)",
    icon: "❌",
  },
};
