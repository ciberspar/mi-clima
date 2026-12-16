
import { analyzeWeather } from "./rules.mjs";
import { generateAnswer } from "./language.mjs";

export const CGI_VERSION = "0.1.0";

export function askCGI(question, weather) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("La pregunta está vacía.");
  }

  if (!weather || typeof weather !== "object") {
    throw new Error("No se recibieron datos meteorológicos de Clima G.");
  }

  const analysis = analyzeWeather(weather);
  const answer = generateAnswer(question, analysis);

  return {
    engine: "Clima G Intelligence",
    version: CGI_VERSION,
    message: answer.message,
    intent: answer.intent,
    events: answer.events ?? [],
    reason: answer.reason ?? null,
    current: analysis.current,
    analyzedForecastItems: analysis.analyzedForecastItems,
    source: "Clima G",
    externalAI: false
  };
}

