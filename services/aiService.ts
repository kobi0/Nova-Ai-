
import { GoogleGenAI, GenerateContentParameters, GenerateContentResponse, Modality } from "@google/genai";

/**
 * AI Service Gateway - Directly uses Gemini SDK in the browser
 */

const MAX_RETRIES = 2;
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Memoized AI client
let aiClient: GoogleGenAI | null = null;
const getAI = () => {
    if (!aiClient) {
        const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || "";
        aiClient = new GoogleGenAI({ apiKey });
    }
    return aiClient;
};

export const aiService = {
  /**
   * Internal generator with retry logic
   */
  async _executeWithRetry(fn: () => Promise<any>): Promise<any> {
    let lastError;
    for (let i = 0; i <= MAX_RETRIES; i++) {
      try {
        return await fn();
      } catch (error: any) {
        lastError = error;
        // Only retry on network errors or rate limits (429)
        const isRetryable = error.message?.includes('429') || error.message?.includes('fetch') || error.status === 429;
        if (!isRetryable || i === MAX_RETRIES) break;
        
        const delay = Math.pow(2, i) * 1000 + Math.random() * 1000;
        console.warn(`AI Request failed. Retrying in ${Math.round(delay)}ms... (Attempt ${i + 1}/${MAX_RETRIES})`);
        await sleep(delay);
      }
    }
    throw lastError;
  },

  async generate(params: GenerateContentParameters): Promise<GenerateContentResponse> {
    return this._executeWithRetry(async () => {
      const ai = getAI();
      try {
        const response = await ai.models.generateContent(params);
        return response;
      } catch (e: any) {
        console.error("aiService: Error generating content:", e);
        throw e;
      }
    });
  },

  async generateText(prompt: string, model: string = 'gemini-3-flash-preview', systemInstruction?: string): Promise<string> {
    const response = await this.generate({
      model,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: systemInstruction ? { systemInstruction } : undefined
    });
    return response.text || "";
  },

  async generateSpeech(prompt: string, config: any): Promise<string | undefined> {
    console.log("aiService: Generating speech for prompt:", prompt.substring(0, 50) + "...");
    try {
        const response = await this.generate({
          model: "gemini-3.1-flash-tts-preview",
          contents: [{ parts: [{ text: prompt }] }],
          config: {
            speechConfig: config,
            responseModalities: [Modality.AUDIO]
          }
        });
        const data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (data) {
            console.log("aiService: Speech generated successfully, data length:", data.length);
        } else {
            console.warn("aiService: Speech generation returned no audio data.");
        }
        return data;
    } catch (e: any) {
        console.error("aiService: Speech generation failed:", e);
        if (e.message?.includes("API key not valid")) {
            throw new Error("The provided Gemini API key is invalid. Please ensure you are using a valid Google Gemini API key (starts with AIza).");
        }
        throw e;
    }
  },

  /**
   * Auto-categorize a task into 'Work', 'Personal', or 'Errands' using Gemini AI
   */
  async categorizeTask(taskText: string): Promise<'Work' | 'Personal' | 'Errands'> {
    if (!taskText || !taskText.trim()) return 'Personal';
    
    const prompt = `Categorize the following task into exactly ONE of these three categories: "Work", "Personal", or "Errands".

Task: "${taskText.trim()}"

Response Rules:
- Return ONLY one word: "Work", "Personal", or "Errands".
- Do not output explanations or quotes.`;

    try {
      const text = await this.generateText(prompt, 'gemini-3-flash-preview');
      const cleanText = text.trim().replace(/[^a-zA-Z]/g, '');
      const lower = cleanText.toLowerCase();
      if (lower.includes('work')) return 'Work';
      if (lower.includes('errand')) return 'Errands';
      if (lower.includes('personal')) return 'Personal';
    } catch (e) {
      console.warn("aiService: AI task categorization failed, using heuristic fallback:", e);
    }

    // Heuristic fallback
    const lower = taskText.toLowerCase();
    if (/\b(meeting|report|email|client|project|bug|review|code|presentation|slack|zoom|office|deadline|launch|pr|sync|q1|q2|q3|q4|doc|sheet|slides|deck|hire|invoice|budget|salary|manager|standup|ticket)\b/.test(lower)) {
      return 'Work';
    }
    if (/\b(buy|shop|store|groceries|grocery|pick up|pickup|drop off|dropoff|dry cleaning|bank|mail|post office|pharmacy|milk|prescription|return|repair|errand|gas|station|hardware|supermarket|target|walmart)\b/.test(lower)) {
      return 'Errands';
    }
    return 'Personal';
  }
};
