
const number = value => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const result = Number(value);
  return Number.isFinite(result) ? result : null;
};

const validDate = value => {
  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getTime = value => {
  const date = validDate(value);
  if (!date) return null;

  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Cordoba",
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
};

function analyzeForecastItem(item) {
  if (!item || typeof item !== "object") return [];

  const probability = number(item.precipitation_probability);
  const precipitation = number(item.precipitation);
  const rain = number(item.rain);
  const showers = number(item.showers);
  const snowfall = number(item.snowfall);

  const temperature = number(
    item.temperature_2m ?? item.temperature
  );

  const apparent = number(item.apparent_temperature);
  const humidity = number(item.relative_humidity_2m);
  const wind = number(item.wind_speed_10m);
  const gusts = number(item.wind_gusts_10m);
  const pressure = number(item.surface_pressure);
  const uv = number(item.uv_index);
  const visibility = number(item.visibility);
  const cloud = number(item.cloud_cover);
  const dew = number(item.dew_point_2m);
  const code = number(item.weather_code);

  const events = [];
  const time = getTime(item.time);

  if (!time) return events;

  const add = (type, details = {}) => {
    events.push({
      type,
      time,
      timestamp: validDate(item.time)?.toISOString() ?? null,
      ...details
    });
  };

  // PRECIPITACIONES

  if (
    (probability !== null && probability >= 50) ||
    (precipitation !== null && precipitation > 0) ||
    (rain !== null && rain > 0)
  ) {
    add("rain", {
      probability,
      precipitation,
      rain
    });
  }

  if (
    code !== null &&
    code >= 51 && code <= 57
  ) {
    add("drizzle", { weatherCode: code });
  }

  if (
    (code !== null && code >= 80 && code <= 82) ||
    (showers !== null && showers > 0)
  ) {
    add("showers", {
      weatherCode: code,
      showers
    });
  }

  // TORMENTAS Y GRANIZO

  if (code === 95 || code === 96 || code === 99) {
    add("storm", { weatherCode: code });
  }

  if (code === 96 || code === 99) {
    add("hail", { weatherCode: code });
  }

  // NIEVE Y PRECIPITACIÓN ENGELANTE

  if (
    (code !== null && code >= 71 && code <= 77) ||
    (code !== null && code >= 85 && code <= 86) ||
    (snowfall !== null && snowfall > 0)
  ) {
    add("snow", {
      weatherCode: code,
      snowfall
    });
  }

  if (
    code !== null &&
    code >= 56 && code <= 67
  ) {
    add("freezing", { weatherCode: code });
  }

  // TEMPERATURA

  if (temperature !== null && temperature >= 30) {
    add("heat", { temperature });
  }

  if (temperature !== null && temperature >= 35) {
    add("extreme_heat", { temperature });
  }

  if (temperature !== null && temperature <= 5) {
    add("cold", { temperature });
  }

  if (temperature !== null && temperature <= 0) {
    add("frost", { temperature });
  }

  if (apparent !== null) {
    add("feels", { apparentTemperature: apparent });
  }

  // VIENTO

  if (wind !== null && wind >= 20) {
    add("wind", { wind });
  }

  if (gusts !== null && gusts >= 40) {
    add("gusts", { gusts });
  }

  // HUMEDAD Y ROCÍO

  if (humidity !== null) {
    add("humidity", { humidity });
  }

  if (dew !== null) {
    add("dew", { dewPoint: dew });
  }

  // PRESIÓN ATMOSFÉRICA

  if (pressure !== null) {
    add("pressure", { pressure });
  }

  // RADIACIÓN UV

  if (uv !== null && uv >= 3) {
    add("uv", { uv });
  }

  if (uv !== null && uv >= 8) {
    add("high_uv", { uv });
  }

  // NIEBLA Y VISIBILIDAD

  if (
    code === 45 ||
    code === 48 ||
    (visibility !== null && visibility < 1000)
  ) {
    add("fog", {
      weatherCode: code,
      visibility
    });
  }

  if (visibility !== null) {
    add("visibility", { visibility });
  }

  // NUBOSIDAD

  if (cloud !== null && cloud >= 75) {
    add("cloudy", { cloud });
  }

  if (cloud !== null && cloud <= 15) {
    add("clear", { cloud });
  }

  return events;
}

export function analyzeWeather(weather = {}) {
  if (
    !weather ||
    typeof weather !== "object" ||
    Array.isArray(weather)
  ) {
    throw new Error("Los datos meteorológicos no son válidos.");
  }

  const current = weather.current ?? {};

  const forecast = Array.isArray(weather.forecast)
    ? weather.forecast.filter(
        item => item && typeof item === "object"
      )
    : [];

  const events = forecast.flatMap(analyzeForecastItem);

  const currentData = {
    temperature: number(
      current.temperature_2m ?? current.temperature
    ),

    apparentTemperature: number(
      current.apparent_temperature
    ),

    humidity: number(
      current.relative_humidity_2m ?? current.humidity
    ),

    wind: number(
      current.wind_speed_10m ?? current.wind_speed
    ),

    gusts: number(current.wind_gusts_10m),

    precipitation: number(current.precipitation),

    rain: number(current.rain),

    pressure: number(current.surface_pressure),

    uv: number(current.uv_index),

    cloud: number(current.cloud_cover),

    visibility: number(current.visibility),

    dewPoint: number(current.dew_point_2m),

    weatherCode: number(current.weather_code)
  };

  const fields = [
    "temperature_2m",
    "apparent_temperature",
    "relative_humidity_2m",
    "wind_speed_10m",
    "wind_gusts_10m",
    "precipitation",
    "rain",
    "showers",
    "snowfall",
    "precipitation_probability",
    "surface_pressure",
    "uv_index",
    "cloud_cover",
    "visibility",
    "dew_point_2m",
    "weather_code"
  ];

  const availableData = {};

  for (const field of fields) {
    availableData[field] = forecast.some(
      item => number(item[field]) !== null
    );
  }

  return {
    current: currentData,

    // Pronóstico original para el motor de lenguaje.
    forecast,

    // Eventos meteorológicos detectados.
    events,

    analyzedForecastItems: forecast.length,

    availableData
  };
}
