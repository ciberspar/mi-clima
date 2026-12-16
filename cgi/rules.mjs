
const number = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const result = Number(value);
  return Number.isFinite(result) ? result : null;
};

const getTime = (value) => {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Cordoba",
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
};

function analyzeForecastItem(item) {
  const probability = number(item.precipitation_probability);
  const rain = number(item.precipitation);
  const temperature = number(
    item.temperature_2m ?? item.temperature
  );
  const code = number(item.weather_code);

  const events = [];
  const time = getTime(item.time);

  if (!time) return events;

  // Lluvia
  if (
    (probability !== null && probability >= 50) ||
    (rain !== null && rain >= 1)
  ) {
    events.push({
      type: "rain",
      time,
      probability,
      precipitation: rain,
      reason: "Probabilidad de precipitación o precipitación pronosticada."
    });
  }

  // Tormentas
  if (code !== null && code >= 95 && code <= 99) {
    events.push({
      type: "storm",
      time,
      probability,
      weatherCode: code,
      reason: "El pronóstico indica códigos meteorológicos de tormenta."
    });
  }

  // Calor
  if (temperature !== null && temperature >= 35) {
    events.push({
      type: "heat",
      time,
      temperature,
      reason: "Temperatura pronosticada igual o superior a 35 °C."
    });
  }

  // Frío
  if (temperature !== null && temperature <= 0) {
    events.push({
      type: "cold",
      time,
      temperature,
      reason: "Temperatura pronosticada igual o inferior a 0 °C."
    });
  }

  return events;
}

export function analyzeWeather(weather = {}) {
  if (!weather || typeof weather !== "object" || Array.isArray(weather)) {
    throw new Error("Los datos meteorológicos no son válidos.");
  }

  const current = weather.current ?? {};

  const forecast = Array.isArray(weather.forecast)
    ? weather.forecast
    : [];

  const events = forecast.flatMap(analyzeForecastItem);

  return {
    current: {
      temperature: number(
        current.temperature_2m ?? current.temperature
      ),
      humidity: number(
        current.relative_humidity_2m ?? current.humidity
      ),
      wind: number(
        current.wind_speed_10m ?? current.wind_speed
      ),
      precipitation: number(current.precipitation)
    },

    events,

    analyzedForecastItems: forecast.length,

    availableData: {
      temperature: forecast.some(
        item => number(item.temperature_2m ?? item.temperature) !== null
      ),
      precipitation: forecast.some(
        item => number(item.precipitation) !== null
      ),
      probability: forecast.some(
        item => number(item.precipitation_probability) !== null
      ),
      weatherCode: forecast.some(
        item => number(item.weather_code) !== null
      )
    }
  };
}

