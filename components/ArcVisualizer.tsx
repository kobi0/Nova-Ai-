import React, { useRef, useEffect } from 'react';

interface ArcVisualizerProps {
  analyserNode: AnalyserNode;
}

export const ArcVisualizer: React.FC<ArcVisualizerProps> = ({ analyserNode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !analyserNode) return;

    const canvasCtx = canvas.getContext('2d');
    if (!canvasCtx) return;

    const parent = canvas.parentElement;
    if (!parent) return;
    
    const resize = () => {
        const { width, height } = parent.getBoundingClientRect();
        canvas.width = width * 2;
        canvas.height = height * 2;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    const bufferLength = analyserNode.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    let animationFrameId: number;
    let rotation = 0;
    let pulse = 0;

    const draw = () => {
      animationFrameId = requestAnimationFrame(draw);
      analyserNode.getByteFrequencyData(dataArray);

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const maxRadius = Math.min(centerX, centerY) * 0.9;
      
      canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

      let audioSum = 0;
      for(let i = 0; i < bufferLength; i++) audioSum += dataArray[i];
      const avg = audioSum / bufferLength;
      const intensity = avg / 128; // 0 to 2 approx

      rotation += 0.005 + intensity * 0.05;
      pulse += 0.02 + intensity * 0.1;

      // --- JARVIS STYLE ELEMENTS ---
      canvasCtx.shadowBlur = 0;
      canvasCtx.shadowColor = 'transparent';

      // 1. Outer Rotating Ring (Dashed/Tech)
      canvasCtx.save();
      canvasCtx.translate(centerX, centerY);
      canvasCtx.rotate(rotation * 0.3);
      canvasCtx.beginPath();
      canvasCtx.arc(0, 0, maxRadius * 0.98, 0, Math.PI * 2);
      canvasCtx.setLineDash([2, 12]);
      canvasCtx.strokeStyle = `rgba(59, 130, 246, ${0.05 + intensity * 0.1})`;
      canvasCtx.lineWidth = 0.5;
      canvasCtx.stroke();
      canvasCtx.restore();

      // 2. Secondary Ring (Hex Segments)
      canvasCtx.save();
      canvasCtx.translate(centerX, centerY);
      canvasCtx.rotate(-rotation * 0.2);
      for (let i = 0; i < 6; i++) {
          canvasCtx.beginPath();
          const startAngle = i * Math.PI / 3;
          const endAngle = startAngle + Math.PI / 6;
          canvasCtx.arc(0, 0, maxRadius * 0.9, startAngle, endAngle);
          canvasCtx.strokeStyle = `rgba(147, 197, 253, ${0.1 + intensity * 0.2})`;
          canvasCtx.lineWidth = 1.5;
          canvasCtx.stroke();
          
          // Small tech notches
          const notchAngle = startAngle - 0.05;
          canvasCtx.beginPath();
          canvasCtx.moveTo(Math.cos(notchAngle) * maxRadius * 0.88, Math.sin(notchAngle) * maxRadius * 0.88);
          canvasCtx.lineTo(Math.cos(notchAngle) * maxRadius * 0.92, Math.sin(notchAngle) * maxRadius * 0.92);
          canvasCtx.stroke();
      }
      canvasCtx.restore();

      // 3. Hexagon Grid (Faint)
      canvasCtx.save();
      canvasCtx.translate(centerX, centerY);
      canvasCtx.beginPath();
      const hexSize = maxRadius * 0.85;
      for (let i = 0; i < 6; i++) {
          const angle = i * Math.PI / 3;
          const x = Math.cos(angle) * hexSize;
          const y = Math.sin(angle) * hexSize;
          if (i === 0) canvasCtx.moveTo(x, y);
          else canvasCtx.lineTo(x, y);
      }
      canvasCtx.closePath();
      canvasCtx.strokeStyle = `rgba(59, 130, 246, ${0.03 + intensity * 0.05})`;
      canvasCtx.lineWidth = 0.5;
      canvasCtx.stroke();
      canvasCtx.restore();

      // 4. Main Waveform Arcs (More refined)
      const bars = 120;
      canvasCtx.save();
      canvasCtx.translate(centerX, centerY);
      canvasCtx.rotate(rotation * 0.05);
      
      for (let i = 0; i < bars; i++) {
          const rads = (Math.PI * 2) / bars;
          const freqIndex = Math.floor(i * (bufferLength / bars));
          const val = dataArray[freqIndex];
          if (val < 10) continue;

          const barHeight = (val / 255) * maxRadius * 0.4;
          const innerR = maxRadius * 0.55;
          const outerR = innerR + barHeight + (intensity * 10);

          const x1 = Math.cos(i * rads) * innerR;
          const y1 = Math.sin(i * rads) * innerR;
          const x2 = Math.cos(i * rads) * outerR;
          const y2 = Math.sin(i * rads) * outerR;

          canvasCtx.beginPath();
          canvasCtx.moveTo(x1, y1);
          canvasCtx.lineTo(x2, y2);
          canvasCtx.strokeStyle = `rgba(59, 130, 246, ${0.2 + (val/255) * 0.6})`;
          canvasCtx.lineWidth = 1.5;
          canvasCtx.stroke();

          // Tip glow
          if (val > 180) {
              canvasCtx.beginPath();
              canvasCtx.arc(x2, y2, 1, 0, Math.PI * 2);
              canvasCtx.fillStyle = '#fff';
              canvasCtx.fill();
          }
      }
      canvasCtx.restore();

      // 5. Inner Rotating Compass / Crosshair
      canvasCtx.save();
      canvasCtx.translate(centerX, centerY);
      canvasCtx.rotate(rotation * 0.8);
      canvasCtx.strokeStyle = `rgba(59, 130, 246, ${0.1 + intensity * 0.1})`;
      canvasCtx.lineWidth = 0.5;
      
      // Crosshair
      canvasCtx.beginPath();
      canvasCtx.moveTo(-maxRadius * 0.4, 0); canvasCtx.lineTo(-maxRadius * 0.3, 0);
      canvasCtx.moveTo(maxRadius * 0.3, 0); canvasCtx.lineTo(maxRadius * 0.4, 0);
      canvasCtx.moveTo(0, -maxRadius * 0.4); canvasCtx.lineTo(0, -maxRadius * 0.3);
      canvasCtx.moveTo(0, maxRadius * 0.3); canvasCtx.lineTo(0, maxRadius * 0.4);
      canvasCtx.stroke();
      
      // Small inner ring
      canvasCtx.beginPath();
      canvasCtx.arc(0, 0, maxRadius * 0.2, 0, Math.PI * 2);
      canvasCtx.setLineDash([1, 4]);
      canvasCtx.stroke();
      canvasCtx.restore();

      // 6. Pulsing Core (More layered)
      const coreRadius = maxRadius * 0.35 * (1 + intensity * 0.1 + Math.sin(pulse) * 0.03);
      
      // Outer glow
      const outerGlow = canvasCtx.createRadialGradient(centerX, centerY, 0, centerX, centerY, coreRadius * 1.5);
      outerGlow.addColorStop(0, `rgba(59, 130, 246, ${0.1 + intensity * 0.2})`);
      outerGlow.addColorStop(1, 'rgba(59, 130, 246, 0)');
      canvasCtx.fillStyle = outerGlow;
      canvasCtx.beginPath();
      canvasCtx.arc(centerX, centerY, coreRadius * 1.5, 0, Math.PI * 2);
      canvasCtx.fill();

      // Inner core
      const coreGradient = canvasCtx.createRadialGradient(centerX, centerY, 0, centerX, centerY, coreRadius);
      coreGradient.addColorStop(0, `rgba(255, 255, 255, ${0.8 + intensity * 0.2})`);
      coreGradient.addColorStop(0.2, `rgba(147, 197, 253, ${0.6 + intensity * 0.4})`);
      coreGradient.addColorStop(0.6, `rgba(59, 130, 246, ${0.2 + intensity * 0.2})`);
      coreGradient.addColorStop(1, 'rgba(59, 130, 246, 0)');
      
      canvasCtx.fillStyle = coreGradient;
      canvasCtx.beginPath();
      canvasCtx.arc(centerX, centerY, coreRadius, 0, Math.PI * 2);
      canvasCtx.fill();

      // 7. Center Focal Point
      canvasCtx.beginPath();
      canvasCtx.arc(centerX, centerY, 2 + intensity * 3, 0, Math.PI * 2);
      canvasCtx.fillStyle = '#fff';
      canvasCtx.shadowBlur = 15;
      canvasCtx.shadowColor = '#3b82f6';
      canvasCtx.fill();
      canvasCtx.shadowBlur = 0;
      
      // 8. Orbiting Data Nodes
      for (let i = 0; i < 4; i++) {
          const orbitRotation = rotation * (0.5 + i * 0.3);
          const orbitRadius = maxRadius * (0.75 + Math.sin(pulse * 0.5 + i) * 0.05);
          const ox = centerX + Math.cos(orbitRotation) * orbitRadius;
          const oy = centerY + Math.sin(orbitRotation) * orbitRadius;
          
          canvasCtx.beginPath();
          canvasCtx.arc(ox, oy, 1, 0, Math.PI * 2);
          canvasCtx.fillStyle = `rgba(255, 255, 255, ${0.4 + intensity})`;
          canvasCtx.fill();
          
          // Connecting line to core
          canvasCtx.beginPath();
          canvasCtx.moveTo(centerX + Math.cos(orbitRotation) * coreRadius, centerY + Math.sin(orbitRotation) * coreRadius);
          canvasCtx.lineTo(ox, oy);
          canvasCtx.strokeStyle = `rgba(59, 130, 246, ${0.05 + intensity * 0.05})`;
          canvasCtx.lineWidth = 0.5;
          canvasCtx.stroke();
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [analyserNode]);

  return <canvas ref={canvasRef} className="w-full h-full" />;
};
