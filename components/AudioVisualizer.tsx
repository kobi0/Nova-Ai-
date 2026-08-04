import React, { useRef, useEffect } from 'react';

interface AudioVisualizerProps {
  analyserNode: AnalyserNode | null;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ analyserNode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !analyserNode) return;

    const canvasCtx = canvas.getContext('2d');
    if (!canvasCtx) return;

    // Set canvas to its display size
    const parent = canvas.parentElement;
    if (!parent) return;
    const { width, height } = parent.getBoundingClientRect();
    canvas.width = width;
    canvas.height = height;

    analyserNode.fftSize = 512;
    const bufferLength = analyserNode.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    let animationFrameId: number;
    
    const draw = () => {
      animationFrameId = requestAnimationFrame(draw);
      analyserNode.getByteFrequencyData(dataArray);

      canvasCtx.clearRect(0, 0, width, height);
      
      const sliceWidth = (width * 1.0) / bufferLength;
      let x = 0;

      const drawWave = (inverted: boolean) => {
        canvasCtx.beginPath();
        canvasCtx.moveTo(0, height / 2);

        for (let i = 0; i < bufferLength; i++) {
            const v = dataArray[i] / 128.0;
            // Enhanced amplitude for a more dramatic effect
            const y = (v * height) * 0.6; 

            const finalY = inverted ? height / 2 - y / 2 : height / 2 + y / 2;
            canvasCtx.lineTo(x, finalY);
            x += sliceWidth;
        }

        canvasCtx.lineTo(width, height / 2);

        // Enhanced gradient and glow for a more "Jarvis-like" feel
        const gradient = canvasCtx.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.2)');
        gradient.addColorStop(0.5, 'rgba(96, 165, 250, 1)');
        gradient.addColorStop(1, 'rgba(59, 130, 246, 0.2)');
        
        canvasCtx.strokeStyle = gradient;
        canvasCtx.shadowColor = 'rgba(96, 165, 250, 1)';
        canvasCtx.shadowBlur = 15;
        canvasCtx.lineWidth = 3; // Thicker line
        canvasCtx.stroke();
      }

      // Draw top wave
      x = 0;
      drawWave(true);

      // Draw bottom wave
      x = 0;
      drawWave(false);

    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [analyserNode, canvasRef]);

  return <canvas ref={canvasRef} />;
};