import { GoogleGenAI, Type, Schema } from "@google/genai";
import { DiagnosisResult } from '../types';

const processFileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
};

export const analyzeAudioForDLD = async (audioFile: File): Promise<DiagnosisResult> => {
  const apiKey = (typeof process !== 'undefined' && process.env) ? process.env.API_KEY : undefined;

  // Mock Data for Demo Mode (No Key)
  if (!apiKey) {
    console.warn("No API Key found. Returning mock DLD analysis.");
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          hasDLD: true,
          confidence: 92.4,
          severity: 'Moderate',
          reasoning: "Analysis detects significant deviations in morphosyntactic processing. The subject consistently omits past-tense markers (-ed) and exhibits cluster reduction in complex syllables.",
          gradCamDescription: "AI focus (Red Zones) is concentrated in the 2000Hz-4000Hz high-frequency band. This correlates with the acoustic signature of fricatives (/s/, /f/), where the child exhibits articulation blurring.",
          clinicalScores: [
            { category: 'Phonology', score: 65, assessment: "Below Average" },
            { category: 'Morphosyntax', score: 78, assessment: "Borderline" },
            { category: 'Fluency', score: 40, assessment: "Significantly Impaired" }
          ],
          timeline: [
            { timestamp: "0.0s - 5.0s", status: "Normal", observation: "Initial sentence production is clear." },
            { timestamp: "5.1s - 10.0s", status: "Risk Detected", observation: "High spectral flatness detected. Prolonged silence (1.2s) indicates word-finding difficulty (Mazes)." },
            { timestamp: "15.0s - 20.0s", status: "Risk Detected", observation: "Cluster reduction detected in the word 'stop' -> 'top'." }
          ]
        });
      }, 3000);
    });
  }

  const ai = new GoogleGenAI({ apiKey });
  
  try {
    const base64Audio = await processFileToBase64(audioFile);

    const responseSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        hasDLD: { type: Type.BOOLEAN },
        confidence: { type: Type.NUMBER, description: "Confidence score 0-100" },
        severity: { type: Type.STRING, enum: ['Mild', 'Moderate', 'Severe', 'Typical'] },
        reasoning: { type: Type.STRING },
        gradCamDescription: { type: Type.STRING, description: "Description of what the acoustic heatmap reveals about specific frequency bands." },
        clinicalScores: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    category: { type: Type.STRING, enum: ['Phonology', 'Morphosyntax', 'Fluency'] },
                    score: { type: Type.NUMBER, description: "Score out of 100" },
                    assessment: { type: Type.STRING }
                }
            }
        },
        timeline: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    timestamp: { type: Type.STRING },
                    status: { type: Type.STRING, enum: ['Normal', 'Risk Detected'] },
                    observation: { type: Type.STRING }
                }
            }
        }
      },
      required: ["hasDLD", "confidence", "severity", "reasoning", "gradCamDescription", "clinicalScores", "timeline"],
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash-exp',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: audioFile.type || 'audio/wav',
              data: base64Audio
            }
          },
          {
            text: `You are an AI research tool ("DLD-AudioScope") analyzing child speech for Developmental Language Disorder.
            
            Perform a Multi-Task Learning analysis:
            
            1. **Classification Head**: Determine DLD probability (Confidence) and Severity.
            2. **Acoustic Feature Head (Grad-CAM Simulation)**: Identify which frequency bands (e.g., 2-4kHz) are abnormal. Describe what acoustic features (fricatives, stops) are affected.
            3. **Clinical Scoring Head**: Rate the child on Phonology (articulation), Morphosyntax (grammar), and Fluency (smoothness) from 0-100.
            4. **Temporal Segmentation**: Break the audio into virtual 5-second segments. For each segment, determine if it is "Normal" or "Risk Detected" and describe the specific error (e.g., "Cluster reduction", "Word-finding pause").

            Return strict JSON.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response content from Gemini.");
    
    return JSON.parse(text) as DiagnosisResult;

  } catch (error: any) {
    console.error("Gemini Analysis Error:", error);
    const message = error.message || "Unknown error occurred during AI analysis";
    throw new Error(message);
  }
};