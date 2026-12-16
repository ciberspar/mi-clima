import { analyzeWeather } from "./rules.mjs";
import { generateAnswer } from "./language.mjs";

export const CGI_VERSION = "0.3.0";

export function askCGI(question, weather) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("La pregunta está vacía.");
  }

  if (!weather || typeof weather !== "object") {
    throw new Error("No se recibieron datos meteorológicos de Clima G.");
  }

  const hourly = weather.hourly ?? {};
  const times = Array.isArray(hourly.time) ? hourly.time : [];

  const fields = [
    "temperature_2m", "relative_humidity_2m", "dew_point_2m",
    "apparent_temperature", "weather_code",
    "precipitation_probability", "precipitation", "rain",
    "showers", "snowfall", "snow_depth", "wind_speed_10m",
    "wind_direction_10m", "wind_gusts_10m", "surface_pressure",
    "pressure_msl", "cloud_cover", "visibility", "uv_index", "is_day"
  ];

  const forecast = times.map((time, i) => {
    const item = { time };
    for (const field of fields) {
      item[field] = hourly[field]?.[i] ?? null;
    }
    return item;
  });

  const analysis = analyzeWeather({ ...weather, forecast });
  const answer = generateAnswer(question, analysis);

  return {
    engine: "Clima G Intelligence",
    version: CGI_VERSION,
    message: answer.message,
    intent: answer.intent,
    period: answer.period ?? null,
    events: answer.events ?? [],
    reason: answer.reason ?? null,
    current: analysis.current,
    analyzedForecastItems: analysis.analyzedForecastItems,
    source: "Clima G / Open-Meteo",
    externalAI: false
  };
}
