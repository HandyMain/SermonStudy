
import { GoogleGenAI, Modality, FunctionDeclaration, Type, LiveServerMessage } from "@google/genai";
import { LiveConnectionCallbacks, LiveInsight, TranslationItem, QuizQuestion } from "../types";

if (!process.env.API_KEY) {
  console.warn("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

// --- Standard Study Functions ---

export const generateStudyGuide = async (scriptureReference: string) => {
  const userPrompt = `
    Please provide a detailed study guide for the scripture: **${scriptureReference}**.
    
    Structure your response using the following Markdown format exactly:

    ### 1. Full Verse Text
    (Provide the full, quoted text of the verse. Wrap words spoken by Jesus in [RED_LETTER] tags.)

    ### 2. Description and Context
    (Provide a summary. If specific locations are mentioned, mention them for map grounding.)

    ### 3. Historical & Cultural Background
    (Explain the setting, customs, and author's intent.)

    ### 4. Key Word Analysis
    (Pick 2-3 original Hebrew/Greek words and explain their deeper meaning.)

    ### 5. Key Takeaways
    (Bulleted list of practical applications.)

    ### 6. Cross References
    (List 3 related verses with brief explanations.)
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: userPrompt,
    config: {
      tools: [{ googleSearch: {} }, { googleMaps: {} }],
      systemInstruction: "You are a scholarly Bible assistant. Use specific historical and theological accuracy.",
      temperature: 0.3,
    }
  });

  return response;
};

export const searchTopic = async (query: string) => {
  const prompt = `Provide a biblical analysis on the topic: "${query}". Include key verses, theological concepts, and historical context.`;
  
  return await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      systemInstruction: "You are a helpful theologian. Provide clear, sourced biblical answers.",
    }
  });
};

export const createChatSession = () => {
  return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: "You are a Socratic Bible tutor. Answer questions based on the provided scripture context. Be concise but deep.",
    }
  });
};

// --- Advanced Features (Comparisons & Quiz) ---

export const generateTranslations = async (reference: string): Promise<TranslationItem[]> => {
  const prompt = `Compare the scripture ${reference} across these versions: KJV, NIV, ESV, and the Original Language (Hebrew/Greek with interlinear).`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            version: { type: Type.STRING },
            text: { type: Type.STRING },
            nuance: { type: Type.STRING, description: "Analysis of the translation choice or linguistic nuance." }
          },
          required: ["version", "text", "nuance"]
        }
      }
    }
  });

  return JSON.parse(response.text || "[]");
};

export const generateQuiz = async (context: string): Promise<QuizQuestion[]> => {
  const prompt = `Generate 3 multiple-choice questions to test understanding of this study context: ${context.substring(0, 3000)}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswer: { type: Type.INTEGER, description: "Index of the correct option (0-based)" },
            explanation: { type: Type.STRING, description: "Why this is correct." }
          },
          required: ["question", "options", "correctAnswer", "explanation"]
        }
      }
    }
  });

  return JSON.parse(response.text || "[]");
};


// --- Multimedia Functions ---

export const generateVisualMeditation = async (prompt: string) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: `Create a historically accurate, photorealistic, or symbolic artistic representation of this biblical scene/concept: ${prompt}. Do not include text in the image. Cinematic lighting.`,
      config: {
        responseMimeType: 'image/png' // Just requesting the format, logic handles base64 extraction
      }
    });

    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (e) {
    console.error("Image gen error", e);
    throw e;
  }
};

export const generateAudioSummary = async (text: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: `Summarize this bible study in a warm, engaging, podcast-host style (approx 30 seconds): ${text}`,
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } },
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts;
    if (parts?.[0]?.inlineData?.data) {
      return parts[0].inlineData.data;
    }
    return null;
  } catch (e) {
    console.error("Audio gen error", e);
    throw e;
  }
};

export const playAudio = async (base64Audio: string, audioContext: AudioContext) => {
  const binaryString = atob(base64Audio);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  const audioBuffer = await audioContext.decodeAudioData(bytes.buffer);
  const source = audioContext.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioContext.destination);
  source.start(0);
};

// --- LIVE API IMPLEMENTATION ---

const sermonTools: FunctionDeclaration[] = [
  {
    name: "logScripture",
    description: "Log a scripture reference mentioned by the speaker.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        reference: { type: Type.STRING, description: "The book, chapter, and verse (e.g. John 3:16)" },
        text: { type: Type.STRING, description: "The content of the verse if quoted" }
      },
      required: ["reference"]
    }
  },
  {
    name: "logKeyPoint",
    description: "Log a main point, key takeaway, or profound statement made by the speaker.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        point: { type: Type.STRING, description: "The key point summary" }
      },
      required: ["point"]
    }
  },
  {
    name: "logBulletList",
    description: "Log a structured list of items mentioned by the speaker (e.g., '3 ways to pray', '4 types of love').",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "The title of the list" },
        items: { 
          type: Type.ARRAY, 
          items: { type: Type.STRING },
          description: "The items in the list"
        }
      },
      required: ["title", "items"]
    }
  },
  {
    name: "logTheologicalTerm",
    description: "Log a complex theological term mentioned and provide a brief definition.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        term: { type: Type.STRING, description: "The word (e.g., Sanctification, Agape)" },
        definition: { type: Type.STRING, description: "A brief definition of the term contextually." }
      },
      required: ["term", "definition"]
    }
  }
];

export const connectToLiveSermon = async (callbacks: LiveConnectionCallbacks) => {
  const stream = await navigator.mediaDevices.getUserMedia({ 
      audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true
      } 
  });
  
  const audioContext = new AudioContext({ sampleRate: 16000 });
  const source = audioContext.createMediaStreamSource(stream);
  
  // Script Processor for raw PCM extraction & Volume Analysis
  const processor = audioContext.createScriptProcessor(4096, 1, 1);
  
  // Workaround for browser audio output feedback loop
  const zeroGain = audioContext.createGain();
  zeroGain.gain.value = 0;
  
  source.connect(processor);
  processor.connect(zeroGain);
  zeroGain.connect(audioContext.destination);

  const session = await ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-09-2025',
    callbacks: {
      onopen: () => {
        callbacks.onStatusChange('connected');
        
        processor.onaudioprocess = (e) => {
          const inputData = e.inputBuffer.getChannelData(0);
          
          // Calculate Volume (RMS) for visualizer
          let sum = 0;
          for (let i = 0; i < inputData.length; i++) {
             sum += inputData[i] * inputData[i];
          }
          const rms = Math.sqrt(sum / inputData.length);
          callbacks.onVolume(Math.min(1, rms * 5)); // Boost factor for visibility

          // PCM Conversion for Gemini
          const pcmData = new Int16Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) {
            // Clamp and scale to Int16
            const s = Math.max(-1, Math.min(1, inputData[i]));
            pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
          }

          const base64Audio = btoa(
            String.fromCharCode(...new Uint8Array(pcmData.buffer))
          );

          session.sendRealtimeInput([{
            mimeType: "audio/pcm;rate=16000",
            data: base64Audio
          }]);
        };
      },
      onmessage: (msg: LiveServerMessage) => {
        // Handle Transcript
        const transcript = msg.serverContent?.modelTurn?.parts?.find(p => p.text)?.text;
        if (msg.serverContent?.inputTranscription) {
           // No-op
        }

        // Handle Function Calls (Insights)
        if (msg.toolCall) {
          for (const fc of msg.toolCall.functionCalls) {
             const args = fc.args as any;
             let insight: LiveInsight | null = null;
             
             if (fc.name === 'logScripture') {
                insight = {
                    id: fc.id,
                    type: 'scripture',
                    title: args.reference,
                    content: args.text || "Scripture Reference",
                    timestamp: new Date().toLocaleTimeString()
                };
             } else if (fc.name === 'logKeyPoint') {
                insight = {
                    id: fc.id,
                    type: 'key_point',
                    title: "Key Point",
                    content: args.point,
                    timestamp: new Date().toLocaleTimeString()
                };
             } else if (fc.name === 'logBulletList') {
                insight = {
                    id: fc.id,
                    type: 'list',
                    title: args.title || "List",
                    content: Array.isArray(args.items) ? args.items : [args.items],
                    timestamp: new Date().toLocaleTimeString()
                };
             } else if (fc.name === 'logTheologicalTerm') {
                insight = {
                    id: fc.id,
                    type: 'definition',
                    title: args.term,
                    content: args.definition,
                    timestamp: new Date().toLocaleTimeString()
                };
             }

             if (insight) {
                 callbacks.onInsight(insight);
             }

             // Respond to tool call to keep session happy
             session.sendToolResponse({
                functionResponses: [{
                    id: fc.id,
                    name: fc.name,
                    response: { result: "ok" }
                }]
             });
          }
        }
      },
      onclose: () => callbacks.onStatusChange('disconnected'),
      onerror: (e) => {
          console.error(e);
          callbacks.onStatusChange('error');
      }
    },
    config: {
      responseModalities: [Modality.AUDIO], 
      speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' }}
      },
      systemInstruction: `
        You are an active listener for a church sermon. Your job is to extract structured data LIVE.
        
        1. Listen for scripture references (e.g., "In John 3:16..."). Use 'logScripture'.
        2. Listen for profound statements or main takeaways. Use 'logKeyPoint'.
        3. Listen for numbered lists (e.g., "There are three types of love..."). Use 'logBulletList'.
        4. Listen for complex theological words (e.g. "Sanctification", "Propitiation", "Agape"). Use 'logTheologicalTerm'.
        
        Be aggressive in capturing these. Do not interrupt via audio, just use the tools.
      `,
      tools: [{ functionDeclarations: sermonTools }],
    }
  });

  return {
    disconnect: () => {
        processor.disconnect();
        source.disconnect();
        zeroGain.disconnect();
        audioContext.close();
        stream.getTracks().forEach(t => t.stop());
    }
  };
};
