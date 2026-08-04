import { GoogleGenAI, Modality } from '@google/genai';

async function testAudioResponse() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
  const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1alpha' } });

  console.log("Connecting live with gemini-2.0-flash-live-001...");
  
  let session: any = null;
  session = await ai.live.connect({
    model: 'gemini-2.0-flash-live-001',
    config: {
      responseModalities: [Modality.AUDIO],
      systemInstruction: "You are Nova, an AI assistant. Say hello immediately in speech when you receive input.",
    },
    callbacks: {
      onopen: () => {
        console.log("Connected! Sending initial audio or text input...");
      },
      onmessage: (msg: any) => {
        console.log("--> RECEIVED MESSAGE:");
        if (msg.serverContent) {
          console.log("serverContent:", JSON.stringify(msg.serverContent, null, 2));
        } else {
          console.log("msg:", JSON.stringify(msg, null, 2));
        }
      },
      onerror: (err: any) => {
        console.error("OnError:", err);
      },
      onclose: (e: any) => {
        console.log("OnClose:", e?.code, e?.reason);
      }
    }
  });

  // Generate 1 second of audio
  const sampleRate = 16000;
  const pcm16 = new Int16Array(sampleRate);
  for (let i = 0; i < sampleRate; i++) {
    pcm16[i] = Math.sin(2 * Math.PI * 440 * (i / sampleRate)) * 8000;
  }
  const u8 = new Uint8Array(pcm16.buffer);
  let binary = '';
  for (let i = 0; i < u8.length; i++) binary += String.fromCharCode(u8[i]);
  const base64Audio = btoa(binary);

  // Send realtime input
  console.log("Sending realtime audio chunk...");
  session.sendRealtimeInput({
    media: {
      data: base64Audio,
      mimeType: 'audio/pcm;rate=16000'
    }
  });

  await new Promise((r) => setTimeout(r, 6000));
  session.close();
}

testAudioResponse();
