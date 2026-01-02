import React, { useState, useRef } from 'react';
import { Upload, Play, Square, Activity, FileAudio, CheckCircle2, AlertTriangle, BrainCircuit, ChevronRight, BarChart3, Info, XCircle, Mic, AlertCircle, Clock, Eye } from 'lucide-react';
import SpectrogramView from './SpectrogramView';
import { analyzeAudioForDLD } from '../services/geminiService';
import { DiagnosisStatus, DiagnosisResult, AudioMetadata } from '../types';

const Dashboard: React.FC = () => {
  const [status, setStatus] = useState<DiagnosisStatus>(DiagnosisStatus.IDLE);
  const [file, setFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<AudioMetadata | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      
      const audio = new Audio(URL.createObjectURL(selectedFile));
      audio.onloadedmetadata = () => {
        setMetadata({
          name: selectedFile.name,
          duration: audio.duration,
          size: selectedFile.size,
          sampleRate: 44100 
        });
      };
      
      setStatus(DiagnosisStatus.IDLE);
      setResult(null);
      setErrorMessage(null);
    }
  };

  const startAnalysis = async () => {
    if (!file) return;
    setErrorMessage(null);

    try {
      // Simulation of pipeline stages
      setStatus(DiagnosisStatus.PREPROCESSING);
      await new Promise(r => setTimeout(r, 800));

      setStatus(DiagnosisStatus.GENERATING_SPECTROGRAM);
      await new Promise(r => setTimeout(r, 800));

      setStatus(DiagnosisStatus.ANALYZING);
      
      const diagnosis = await analyzeAudioForDLD(file);
      
      setResult(diagnosis);
      setStatus(DiagnosisStatus.COMPLETED);
      
    } catch (error: any) {
      console.error(error);
      setStatus(DiagnosisStatus.ERROR);
      setErrorMessage(error.message || "Failed to connect to AI Service.");
    }
  };

  const togglePlayback = () => setIsPlaying(!isPlaying);

  const formatTime = (time: number) => {
    const min = Math.floor(time / 60);
    const sec = Math.floor(time % 60);
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  // Helper for progress bar color
  const getScoreColor = (score: number) => {
    if (score > 80) return 'bg-green-500'; // Good
    if (score > 60) return 'bg-yellow-500'; // Average
    return 'bg-red-500'; // Poor
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8">
      {/* 1. Header & Input Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
           <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg">
             <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Activity className="text-teal-400 w-5 h-5" />
                Data Input
             </h2>
             
             <div 
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer ${file ? 'border-teal-500 bg-teal-900/10' : 'border-slate-600 hover:border-slate-400'}`}
              onClick={() => fileInputRef.current?.click()}
            >
              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="audio/*,.wav,.mp3" />
              {file ? (
                <div className="flex flex-col items-center">
                  <FileAudio className="w-8 h-8 text-teal-400 mb-2" />
                  <span className="text-white font-medium text-sm truncate max-w-full">{file.name}</span>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <Upload className="w-8 h-8 text-slate-500 mb-2" />
                  <span className="text-slate-400 text-xs">Upload .WAV file</span>
                </div>
              )}
            </div>

            <button
              onClick={startAnalysis}
              disabled={!file || status !== DiagnosisStatus.IDLE}
              className={`w-full mt-4 py-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg
                ${!file || status !== DiagnosisStatus.IDLE 
                  ? 'bg-slate-700 text-slate-500 cursor-not-allowed' 
                  : 'bg-teal-600 hover:bg-teal-500 text-white hover:scale-[1.05]'}`}
            >
              {status === DiagnosisStatus.IDLE ? "Run Multi-Task Analysis" : "Processing..."}
            </button>
           </div>
        </div>
        
        <div className="lg:col-span-2 flex flex-col justify-center">
           <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700/50 h-full">
             <h3 className="text-slate-400 text-sm uppercase tracking-wider mb-2">System Status</h3>
             <div className="flex items-center gap-4 text-sm">
                <div className={`flex items-center gap-2 ${status === DiagnosisStatus.PREPROCESSING ? 'text-teal-400' : 'text-slate-500'}`}>
                   <span className="w-2 h-2 rounded-full bg-current animate-pulse"></span> Pre-processing
                </div>
                <ChevronRight className="w-4 h-4 text-slate-600" />
                <div className={`flex items-center gap-2 ${status === DiagnosisStatus.GENERATING_SPECTROGRAM ? 'text-teal-400' : 'text-slate-500'}`}>
                   <span className="w-2 h-2 rounded-full bg-current animate-pulse"></span> Mel Spectrogram
                </div>
                <ChevronRight className="w-4 h-4 text-slate-600" />
                <div className={`flex items-center gap-2 ${status === DiagnosisStatus.ANALYZING ? 'text-teal-400' : 'text-slate-500'}`}>
                   <span className="w-2 h-2 rounded-full bg-current animate-pulse"></span> ResNet Inference
                </div>
             </div>
             {errorMessage && <p className="text-red-400 text-xs mt-4">{errorMessage}</p>}
           </div>
        </div>
      </div>

      {/* 2. REPORT GENERATION - The 4 Dimensions */}
      {status === DiagnosisStatus.COMPLETED && result && (
        <div className="space-y-8 animate-fade-in">
            
            {/* DIMENSION 1: CONCLUSION (The "Head" Output) */}
            <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
                <div className="p-4 bg-slate-900 border-b border-slate-700 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                        <Activity className="w-5 h-5 text-teal-400" />
                        1. Diagnostic Conclusion
                    </h2>
                    <span className={`px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${result.hasDLD ? 'bg-amber-500 text-slate-900' : 'bg-green-500 text-slate-900'}`}>
                        {result.hasDLD ? 'Positive (Risks Identified)' : 'Typical Development'}
                    </span>
                </div>
                
                {/* REFACTORED LAYOUT: 2 Rows */}
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                     {/* Row 1: Metrics */}
                     <div className="text-center p-6 bg-slate-900/50 rounded-lg flex flex-col justify-center border border-slate-700/50">
                        <div className="text-sm text-slate-400 uppercase mb-2">DLD Probability</div>
                        <div className="text-4xl font-bold text-white tracking-tight">{result.confidence}%</div>
                        <div className="text-xs text-slate-500 mt-2">Confidence Score</div>
                     </div>
                     <div className="text-center p-6 bg-slate-900/50 rounded-lg flex flex-col justify-center border border-slate-700/50">
                        <div className="text-sm text-slate-400 uppercase mb-2">Severity Assessment</div>
                        <div className={`text-4xl font-bold ${result.hasDLD ? 'text-amber-400' : 'text-green-400'} tracking-tight`}>{result.severity}</div>
                        <div className="text-xs text-slate-500 mt-2">Classification</div>
                     </div>
                     
                     {/* Row 2: Reasoning (Full Width) */}
                     <div className="md:col-span-2 p-6 bg-slate-900/50 rounded-lg border border-slate-700/50">
                        <div className="text-sm font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                           <BrainCircuit className="w-4 h-4" />
                           Clinical Reasoning
                        </div>
                        <p className="text-base text-slate-200 leading-relaxed">
                            {result.reasoning}
                        </p>
                     </div>
                </div>
            </div>

            {/* DIMENSION 2: VISUAL (Grad-CAM Side-by-Side) */}
            <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
                <div className="p-4 bg-slate-900 border-b border-slate-700 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                        <Eye className="w-5 h-5 text-teal-400" />
                        2. Visual Acoustic Analysis (Grad-CAM)
                    </h2>
                    <button onClick={togglePlayback} className="flex items-center gap-2 text-xs bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded transition-colors text-white">
                        {isPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                        {isPlaying ? "Stop Audio" : "Play Audio"}
                    </button>
                </div>
                <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <div className="mb-2 flex justify-between text-xs text-slate-400 uppercase font-semibold">
                                <span>Input: Mel Spectrogram</span>
                                <span>Raw Signal</span>
                            </div>
                            <SpectrogramView audioFile={file} isPlaying={isPlaying} showGradCam={false} label="Raw Input" />
                        </div>
                        <div>
                             <div className="mb-2 flex justify-between text-xs text-slate-400 uppercase font-semibold">
                                <span>Output: Class Activation Map</span>
                                <span className="text-red-400">Attention Layer</span>
                            </div>
                            <SpectrogramView audioFile={file} isPlaying={isPlaying} showGradCam={true} muted={true} label="Grad-CAM" />
                        </div>
                    </div>
                    {/* Auto-generated Description */}
                    <div className="mt-6 p-4 bg-slate-900/50 border border-slate-700 rounded-lg flex items-start gap-3">
                         <BarChart3 className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
                         <div>
                             <h4 className="text-sm font-bold text-slate-200">Acoustic Feature Interpretation</h4>
                             <p className="text-sm text-slate-400 mt-1 leading-relaxed">
                                {result.gradCamDescription}
                             </p>
                         </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* DIMENSION 3: CLINICAL (Multi-task Scores) */}
                <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden h-full">
                    <div className="p-4 bg-slate-900 border-b border-slate-700">
                        <h2 className="text-lg font-bold text-white flex items-center gap-2">
                            <BrainCircuit className="w-5 h-5 text-teal-400" />
                            3. Clinical Indicators
                        </h2>
                    </div>
                    <div className="p-6 space-y-6">
                        {result.clinicalScores.map((item, idx) => (
                            <div key={idx}>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="font-medium text-slate-300">{item.category}</span>
                                    <span className="text-slate-400 text-xs">{item.score}/100</span>
                                </div>
                                <div className="h-2 w-full bg-slate-700 rounded-full overflow-hidden mb-1">
                                    <div className={`h-full ${getScoreColor(item.score)}`} style={{ width: `${item.score}%` }}></div>
                                </div>
                                <p className="text-xs text-slate-500 italic text-right">{item.assessment}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* DIMENSION 4: TEMPORAL (Timeline Analysis) */}
                <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden h-full">
                    <div className="p-4 bg-slate-900 border-b border-slate-700">
                        <h2 className="text-lg font-bold text-white flex items-center gap-2">
                            <Clock className="w-5 h-5 text-teal-400" />
                            4. Timeline Analysis
                        </h2>
                    </div>
                    <div className="p-0 overflow-y-auto max-h-[300px]">
                        <table className="w-full text-left text-sm text-slate-400">
                            <thead className="bg-slate-900/50 text-xs uppercase font-semibold text-slate-500 sticky top-0">
                                <tr>
                                    <th className="px-6 py-3">Time</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3">Observation</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700">
                                {result.timeline.map((segment, idx) => (
                                    <tr key={idx} className="hover:bg-slate-700/30 transition-colors">
                                        <td className="px-6 py-4 font-mono text-xs text-slate-300 whitespace-nowrap">{segment.timestamp}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${segment.status === 'Normal' ? 'bg-slate-700 text-slate-300' : 'bg-red-900/30 text-red-400 border border-red-900'}`}>
                                                {segment.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-xs text-slate-300">
                                            {segment.observation}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

        </div>
      )}
    </div>
  );
};

export default Dashboard;