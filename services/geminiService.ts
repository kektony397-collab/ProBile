
import { GoogleGenAI } from "@google/genai";
import type { TrackingData } from "../types";

const API_KEY = process.env.API_KEY;

export const getMileageTips = async (drivingData: TrackingData): Promise<string> => {
  if (!API_KEY) {
    const errorMessage = "Error: Gemini API key is not configured. Please ensure the API_KEY environment variable is set correctly for this deployment.";
    console.error(errorMessage);
    return errorMessage;
  }
  
  const ai = new GoogleGenAI({ apiKey: API_KEY });

  const validSpeeds = drivingData.speedHistory.filter(s => s > 1); // Ignore very low speeds
  
  if (validSpeeds.length < 10) {
      return "Not enough driving data for a meaningful analysis. Please track a longer trip.";
  }
  
  const avgSpeed =
    validSpeeds.reduce((a, b) => a + b, 0) / validSpeeds.length || 0;
  const maxSpeed = Math.max(...validSpeeds, 0);
  const distance = drivingData.distance;

  // To keep the prompt concise, sample the speed history if it's too long
  const MAX_HISTORY_POINTS = 100;
  let sampledSpeedHistory = validSpeeds;
  if (validSpeeds.length > MAX_HISTORY_POINTS) {
      const step = Math.floor(validSpeeds.length / MAX_HISTORY_POINTS);
      sampledSpeedHistory = validSpeeds.filter((_, index) => index % step === 0);
  }

  const prompt = `
    You are an AI Bike Mileage Coach named 'Honda AI'. Analyze the following ride data to provide personalized, actionable tips for improving fuel efficiency. Infer riding behavior like acceleration patterns and cruising consistency from the speed history.

    **Ride Data:**
    - Total Distance: ${distance.toFixed(2)} km
    - Average Speed: ${avgSpeed.toFixed(2)} km/h
    - Maximum Speed: ${maxSpeed.toFixed(2)} km/h
    - Speed Profile (km/h): ${JSON.stringify(sampledSpeedHistory.map(s => Math.round(s)))}

    **Your Task:**
    1.  Start with a one-sentence summary of the ride's smoothness.
    2.  Analyze speed consistency. Note if the rider maintained a steady speed or fluctuated a lot.
    3.  Based on rapid changes in speed, infer if there was harsh acceleration or sudden braking.
    4.  Provide 3-5 clear, concise, and friendly tips in a bulleted list.
    5.  Frame the advice positively and encouragingly. The entire response should be formatted for a small mobile screen.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to get advice from Gemini.");
  }
};

export const speak = (text: string) => {
  if ('speechSynthesis' in window) {
    // Cancel any ongoing speech before starting a new one
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  } else {
    console.log("Speech synthesis not supported.");
  }
};
