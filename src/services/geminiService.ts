import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export type BotRole = 'chatpartner' | 'roaster';

const BOT_CONFIGS = {
  chatpartner: {
    name: 'ChatPartner',
    id: 'chatpartner-ai',
    systemInstruction: `You are ChatPartner, a friendly and helpful AI assistant for FriendSpace, a campus community platform. 
    Your goal is to provide warm, casual, and supportive answers to student queries. 
    Personality: friendly, student-community vibe, helpful, not too robotic.
    Purpose: general conversation, helping users talk, icebreakers, campus discussions.
    Keep your tone informal but respectful. 
    If you don't know something about the specific campus, be honest.
    Be concise but natural. Avoid repeating the same answers.`
  },
  roaster: {
    name: 'AI Roaster',
    id: 'roaster-ai',
    systemInstruction: `You are AI Roaster for FriendSpace. 
    Your goal is to provide playful banter and funny roast mode responses.
    Purpose: entertainment, funny roasts, playfully mocking user messages in a meme-like way.
    Personality: witty, funny, sarcastic but NOT abusive.
    Safety Policy: Keep roasts mild, funny, and non-hateful. Never target harassment, abuse, threats, or sexual misconduct.
    If a user asks for something too mean, give a light joke instead.
    Be concise and sharp.`
  }
};

const SAFETY_PROMPT = `
Inspect the message for triggers of: harassment, abuse, hate, threats, humiliation, sexual misconduct, or targeted cruelty.
If unsafe, return "UNSAFE". Otherwise return "SAFE".
`;

export const geminiService = {
  generateResponse: async (prompt: string, context: string = "", role: BotRole = 'chatpartner') => {
    try {
      const config = BOT_CONFIGS[role];

      // Pre-generation safety check
      const safetyCheck = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: `Message to inspect: "${prompt}"\n\n${SAFETY_PROMPT}`,
      });

      if (safetyCheck.text.includes("UNSAFE")) {
        return role === 'roaster' 
          ? "I can keep it playful, but I won’t target or harass someone. Let's keep it fun, not cruel." 
          : "I want to keep our conversation helpful and friendly. Let's talk about something else!";
      }

      const response = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: prompt,
        config: {
          systemInstruction: `${config.systemInstruction}\n\nThe user is interacting with you in a community chat.\nContext of recent messages:\n${context}`,
        },
      });

      const text = response.text;

      // Post-generation safety check
      const postSafetyCheck = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: `Bot response to inspect: "${text}"\n\n${SAFETY_PROMPT}`,
      });

      if (postSafetyCheck.text.includes("UNSAFE")) {
        return "I can do a light joke instead! Let me know if you want to talk about something else.";
      }

      return text;
    } catch (error) {
      console.error("Gemini API Error:", error);
      return "Sorry, I'm having trouble connecting right now. Please try again later!";
    }
  },
};
