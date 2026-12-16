const number = value => {
  if (value === null || value === undefined || value === "") return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
};

const getTime = value => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Cordoba",
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
};

const weatherDescriptions = {
  0: "cielo despejado",
  1: "mayormente despejado",
  2: "parcialmente nublado",
  3: "nublado",
  45: "niebla",
  48: "niebla con escarcha",
  51: "llovizna ligera",
  53: "llovizna moderada",
  55: "llovizna intensa",
  56: "llovizna engelante ligera",
  57: "llovizna engelante intensa",
  61: "lluvia ligera",
  63: "lluvia moderada",
  65: "lluvia intensa",
  66: "lluvia engelante ligera",
  67: "lluvia engelante intensa",
  71: "nieve ligera",
  73: "nieve moderada",
  75: "nieve intensa",
  77: "granos de nieve",
  80: "chaparrones ligeros",
  81: "chaparrones moderados",
  82: "chaparrones intensos",
  85: "chaparrones de nieve ligeros",
  86: "chaparrones de nieve intensos",
  95: "tormenta",
  96: "tormenta con granizo",
  99: "tormenta con granizo intenso"
};

function analyzeForecastItem(item) {
  const temperature = number(item.temperature_2m);
  const apparent = number(item.apparent_temperature);
  const probability = number(item.precipitation_probability);
  const precipitation = number(item.precipitation);
  const visibility = number(item.visibility);
  const humidity = number(item.relative_humidity_2m);
  const wind = number(item.wind_speed_10m);
  const gusts = number(item.wind_gusts_10m);
  const uv = number(item.uv_index);
  const cloud = number(item.cloud_cover);
  const code = number(item.weather_code);
  const time = getTime(item.time);
  if (!time) return [];

  const events = [];
  const add = (type, reason, extra = {}) =>
    events.push({ type, time, timestamp: item.time, reason, ...extra });

  if ((probability !== null && probability >= 50) ||
      (precipitation !== null && precipitation >= 1)) {
    add("rain", "Posibilidad de precipitación.", { probability, precipitation });
  }

  if (code !== null && code >= 95 && code <= 99) {
    add("storm", "Código meteorológico de tormenta.");
  }

  if (code !== null && code >= 45 && code <= 48) {
    add("fog", "El código meteorológico indica niebla.");
  } else if (visibility !== null && visibility < 1000) {
    add("fog", "Visibilidad inferior a 1 km.", { visibility });
  }

  if (code !== null && ((code >= 71 && code <= 77) ||
      (code >= 85 && code <= 86)) ||
      (number(item.snowfall) ?? 0) > 0) {
    add("snow", "El pronóstico indica nieve.");
  }

  if (code !== null && code >= 56 && code <= 67) {
    add("freezing", "El código indica precipitación engelante.");
  }

  if (code === 96 || code === 99) {
    add("hail", "El código meteorológico indica tormenta con granizo.");
  }

  if (temperature !== null && temperature >= 35) {
    add("heat", "Temperatura igual o superior a 35 °C.", { temperature });
  }

  if (temperature !== null && temperature <= 0) {
    add("cold", "Temperatura igual o inferior a 0 °C.", { temperature });
  }

  if (humidity !== null && humidity >= 85) {
    add("humidity", "Humedad relativa elevada.", { humidity });
  }

  if (wind !== null && wind >= 40) {
    add("wind", "Viento de velocidad elevada.", { wind });
  }

  if (gusts !== null && gusts >= 60) {
    add("gusts", "Ráfagas de viento intensas.", { gusts });
  }

  if (uv !== null && uv >= 6) {
    add("uv", "Índice UV alto o superior.", { uv });
  }

  if (cloud !== null && cloud <= 10) {
    add("clear", "Nubosidad muy baja.", { cloud });
  }

  if (cloud !== null && cloud >= 90) {
    add("cloudy", "Nubosidad muy elevada.", { cloud });
  }

  if (apparent !== null && temperature !== null) {
    add("feels", "Temperatura y sensación térmica disponibles.", {
      temperature, apparent
    });
  }

  return events;
}

export function analyzeWeather(weather = {}) {
  if (!weather || typeof weather !== "object" || Array.isArray(weather)) {
    throw new Error("Los datos meteorológicos no son válidos.");
  }

  const current = weather.current ?? {};
  const forecast = Array.isArray(weather.forecast) ? weather.forecast : [];
  const events = forecast.flatMap(analyzeForecastItem);

  const currentData = {};
  const currentFields = [
    "temperature_2m", "relative_humidity_2m", "apparent_temperature",
    "wind_speed_10m", "wind_direction_10m", "wind_gusts_10m",
    "surface_pressure", "pressure_msl", "weather_code", "cloud_cover",
    "precipitation", "rain", "showers", "snowfall"
  ];

  for (const field of currentFields) {
    currentData[field] = number(current[field]);
  }

  currentData.visibility = number(current.visibility);
  currentData.uv_index = number(current.uv_index);

  return {
    current: currentData,
    events,
    forecast,
    analyzedForecastItems: forecast.length,
    availableData: {
      temperature: forecast.some(x => number(x.temperature_2m) !== null),
      visibility: forecast.some(x => number(x.visibility) !== null),
      humidity: forecast.some(x => number(x.relative_humidity_2m) !== null),
      uv: forecast.some(x => number(x.uv_index) !== null),
      wind: forecast.some(x => number(x.wind_speed_10m) !== null),
      pressure: forecast.some(x => number(x.surface_pressure) !== null),
      precipitation: forecast.some(x => number(x.precipitation) !== null)
    }
  };
}

export { weatherDescriptions };
