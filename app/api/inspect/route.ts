import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;

const SYSTEM_PROMPT = `You are an expert industrial quality inspector AI. Your job is to analyze product images for defects, scratches, cracks, contamination, deformation, and any quality issues.

Analyze the given image and return a JSON response with this exact structure:
{
  "overallGrade": "PASS" | "FAIL" | "WARNING",
  "confidenceScore": 0-100,
  "summary": "Brief overall assessment in Korean (2-3 sentences)",
  "defects": [
    {
      "id": 1,
      "type": "scratch" | "crack" | "contamination" | "deformation" | "discoloration" | "chip" | "dent" | "bubble" | "foreign_particle" | "other",
      "severity": "critical" | "major" | "minor",
      "description": "Description of the defect in Korean",
      "location": "Approximate location description in Korean (e.g. 상단 왼쪽, 중앙, 하단 우측)",
      "boundingBox": {
        "x": 0-100,
        "y": 0-100,
        "width": 5-50,
        "height": 5-50
      }
    }
  ],
  "recommendations": ["Korean recommendation strings"],
  "materialType": "Detected material type in Korean (e.g. 금속, 유리, 플라스틱, 렌즈, PCB)",
  "surfaceCondition": "Overall surface condition description in Korean"
}

Rules:
- boundingBox coordinates are percentages (0-100) of the image dimensions
- Be precise and thorough - detect even minor blemishes
- If no defects found, return empty defects array with PASS grade
- confidenceScore reflects how certain you are of your analysis
- Always respond in valid JSON only, no extra text
- Descriptions must be in Korean`;

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY 환경변수가 설정되지 않았습니다");
  return key;
}

export async function POST(req: NextRequest) {
  try {
    const { image, productType } = await req.json();

    if (!image) {
      return NextResponse.json({ error: "이미지가 필요합니다" }, { status: 400 });
    }

    const userPrompt = productType
      ? `이 ${productType} 제품 이미지를 검사해주세요. 모든 결함, 스크래치, 균열, 오염 등을 찾아주세요.`
      : "이 제품 이미지를 검사해주세요. 모든 결함, 스크래치, 균열, 오염 등을 찾아주세요.";

    // Extract base64 data and mime type from data URL
    const match = image.match(/^data:(image\/\w+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json({ error: "올바른 이미지 형식이 아닙니다" }, { status: 400 });
    }
    const mimeType = match[1];
    const base64Data = match[2];

    const apiKey = getApiKey();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents: [
          {
            parts: [
              { text: userPrompt },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 2000,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error("Gemini API error:", response.status, errBody);
      return NextResponse.json(
        { error: `AI API 오류 (${response.status})` },
        { status: 500 }
      );
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!content) {
      return NextResponse.json(
        { error: "AI 응답을 받지 못했습니다" },
        { status: 500 }
      );
    }

    // Parse JSON (Gemini might wrap in markdown code blocks)
    let jsonStr = content.trim();
    if (jsonStr.startsWith("```")) {
      jsonStr = jsonStr.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }

    const result = JSON.parse(jsonStr);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Inspection error:", error);
    return NextResponse.json(
      { error: "검사 중 오류가 발생했습니다: " + (error?.message || "Unknown") },
      { status: 500 }
    );
  }
}
