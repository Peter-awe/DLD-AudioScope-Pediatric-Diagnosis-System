export enum DiagnosisStatus {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  PREPROCESSING = 'PREPROCESSING', 
  GENERATING_SPECTROGRAM = 'GENERATING_SPECTROGRAM',
  ANALYZING = 'ANALYZING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface SegmentAnalysis {
  timestamp: string; // e.g., "0.0s - 5.0s"
  status: 'Normal' | 'Risk Detected';
  observation: string; // e.g., "High spectral flatness detected, indicating hesitation."
}

export interface ClinicalScore {
  category: 'Phonology' | 'Morphosyntax' | 'Fluency';
  score: number; // 0-100
  assessment: string; // e.g., "Severe impairment"
}

export interface DiagnosisResult {
  hasDLD: boolean;
  confidence: number; // 0-100
  severity: 'Mild' | 'Moderate' | 'Severe' | 'Typical'; 
  reasoning: string;
  
  // Visual Dimension
  gradCamDescription: string; // Explanation of the heatmap focus area
  
  // Clinical Dimension (Multi-task output)
  clinicalScores: ClinicalScore[];
  
  // Temporal Dimension (Time segments)
  timeline: SegmentAnalysis[];
}

export interface AudioMetadata {
  name: string;
  duration: number;
  sampleRate: number;
  size: number;
}