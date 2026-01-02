import React, { useEffect, useRef } from 'react';

interface SpectrogramViewProps {
  audioFile: File | null;
  isPlaying: boolean;
  showGradCam: boolean; // Toggle for the heatmap overlay
  muted?: boolean; // New prop to prevent echo when showing multiple views
  label?: string; // Optional label for the view
}

const SpectrogramView: React.FC<SpectrogramViewProps> = ({ audioFile, isPlaying, showGradCam, muted = false, label }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!audioFile) return;

    const audioUrl = URL.createObjectURL(audioFile);
    const audio = new Audio(audioUrl);
    audio.muted = muted; // Handle muting
    audioElRef.current = audio;

    const initAudio = () => {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      audioContextRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyserRef.current = analyser;

      const source = ctx.createMediaElementSource(audio);
      sourceRef.current = source;
      source.connect(analyser);
      if (!muted) {
          analyser.connect(ctx.destination);
      }
    };

    // Initialize on first interaction or immediately if allowed
    initAudio();

    return () => {
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current.src = '';
      }
      if (audioContextRef.current?.state !== 'closed') {
        audioContextRef.current?.close();
      }
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [audioFile, muted]);

  useEffect(() => {
    if (audioElRef.current && audioContextRef.current) {
      if (isPlaying) {
        if (audioContextRef.current.state === 'suspended') {
          audioContextRef.current.resume();
        }
        audioElRef.current.play();
        draw();
      } else {
        audioElRef.current.pause();
        if (animationRef.current !== null) {
          cancelAnimationFrame(animationRef.current);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  const draw = () => {
    if (!canvasRef.current || !analyserRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const renderFrame = () => {
      animationRef.current = requestAnimationFrame(renderFrame);
      analyserRef.current!.getByteFrequencyData(dataArray);

      ctx.fillStyle = '#0f172a'; // Clear with bg color
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // --- GRAD-CAM BACKGROUND OVERLAY ---
      // This draws the "Red Zone" even if there is silence, so users see the area of interest.
      if (showGradCam) {
        // Define the focus region (e.g., 20% to 50% of the spectrum width)
        const startRatio = 0.15;
        const endRatio = 0.45;
        const startX = canvas.width * startRatio;
        const width = canvas.width * (endRatio - startRatio);
        
        // Faint red background to indicate the zone
        const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, 'rgba(239, 68, 68, 0.05)');
        gradient.addColorStop(1, 'rgba(239, 68, 68, 0.25)');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(startX, 0, width, canvas.height);
        
        // Vertical dashed lines to mark the zone
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(startX, 0); ctx.lineTo(startX, canvas.height);
        ctx.moveTo(startX + width, 0); ctx.lineTo(startX + width, canvas.height);
        ctx.stroke();
        ctx.setLineDash([]); // Reset dash
      }

      const barWidth = (canvas.width / bufferLength) * 2.5;
      let barHeight;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i];

        // Scientific coloring: Blue (low) to Red (high) simulating Spectrogram intensity
        let r = barHeight + (25 * (i / bufferLength));
        let g = 250 * (i / bufferLength);
        let b = 50;
        
        if (showGradCam) {
             // Identify if this specific bar is within the "Attention Region"
             // Using logic consistent with the background overlay above
             const attentionRegion = i > bufferLength * 0.15 && i < bufferLength * 0.45;
             
             if (attentionRegion) {
                 // Highlights bars in this region significantly
                 // Even quiet sounds in this region get a red tint
                 r = 255;
                 g = Math.max(0, 100 - barHeight); // Darker red for louder sounds
                 b = 50;
                 ctx.globalAlpha = 0.9;
             } else {
                 // Dim background to highlight attention
                 ctx.globalAlpha = 0.2;
                 r = 50; g = 50; b = 50;
             }
        } else {
             ctx.globalAlpha = 1;
        }

        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, canvas.height - barHeight / 1.2, barWidth, barHeight / 1.2);

        x += barWidth + 1;
      }
      
      drawGrid(ctx, canvas.width, canvas.height);
    };

    renderFrame();
  };

  const drawGrid = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      
      // Horizontal lines (Frequency bins)
      for(let i = 0; i < height; i+= 40) {
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(width, i);
          ctx.stroke();
      }
      // Vertical lines (Time)
      for(let i = 0; i < width; i+= 60) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, height);
          ctx.stroke();
      }
  };

  return (
    <div className="relative w-full h-48 bg-slate-900 rounded-lg overflow-hidden border border-slate-700 shadow-inner">
      <canvas 
        ref={canvasRef} 
        width={800} 
        height={300} 
        className="w-full h-full object-cover"
      />
      
      {label && (
        <div className="absolute top-2 left-2 bg-slate-900/80 px-2 py-1 rounded text-[10px] text-slate-300 font-bold border border-slate-700 z-10">
            {label}
        </div>
      )}

      {showGradCam && (
        <div className="absolute top-2 right-2 bg-red-500/20 border border-red-500 text-red-200 text-[10px] px-2 py-1 rounded animate-pulse z-10">
          Attention Map Active
        </div>
      )}
    </div>
  );
};

export default SpectrogramView;