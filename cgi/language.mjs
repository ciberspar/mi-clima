
const normalize = value => String(value ?? "")
  .toLowerCase()
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/[¿?¡!,.;:]/g, " ")
  .replace(/\s+/g, " ")
  .trim();

const intents = {
  hail: ["granizo", "granizada", "granizar", "piedras de hielo"],
  storm: ["tormenta", "tormentas", "tronara", "truenos", "relampagos", "actividad electrica"],
  drizzle: ["llovizna", "garua", "garuar"],
  showers: ["chaparron", "chaparrones", "chubasco", "chubascos"],
  snow: ["nieve", "nevar", "nevando", "nevada"],
  freezing: ["lluvia engelante", "precipitacion engelante", "hielo"],
  rain: ["lluvia", "llover", "llueve", "llovera", "llueva", "precipitacion", "mojarse", "paraguas", "se larga", "se viene el agua"],
  heat: ["calor", "caluroso", "calurosa", "bochorno", "temperatura alta"],
  cold: ["frio", "helada", "heladas", "helado", "bajas temperaturas"],
  feels: ["sensacion termica", "sensacion", "como se siente"],
  humidity: ["humedad", "humedo", "humeda"],
  dew: ["punto de rocio", "rocio"],
  gusts: ["rafagas", "rachas de viento"],
  wind: ["viento", "ventoso", "ventosa", "aire fuerte"],
  uv: ["uv", "ultravioleta", "radiacion solar", "indice solar"],
  fog: ["niebla", "neblina", "bruma"],
  visibility: ["visibilidad", "que tanto se ve"],
  pressure: ["presion", "presion atmosferica"],
  cloudy: ["nublado", "nuboso", "nubosidad", "nubes", "cubierto"],
  clear: ["despejado", "soleado", "sol", "cielo limpio"]
};

function detectIntent(question) {
  const text = normalize(question);

  for (const [intent, words] of Object.entries(intents)) {
    if (words.some(word => text.includes(word))) return intent;
  }

  return "general";
}

function detectPeriod(question) {
  const text = normalize(question);

  if (/\b(pasado manana|dentro de dos dias)\b/.test(text)) {
    return "day_after";
  }

  if (/\b(este fin de semana|el fin de semana|finde)\b/.test(text)) {
    return "weekend";
  }

  if (/\b(la semana que viene|proxima semana)\b/.test(text)) {
    return "next_week";
  }

  if (/\b(manana temprano|por la manana|esta manana)\b/.test(text)) {
    return "morning";
  }

  if (/\b(esta tarde|por la tarde)\b/.test(text)) {
    return "afternoon";
  }

  if (/\b(esta noche|por la noche)\b/.test(text)) {
    return "night";
  }

  if (/\b(madrugada)\b/.test(text)) {
    return "dawn";
  }

  if (/\b(manana|mañana)\b/.test(text)) {
    return "tomorrow";
  }

  if (/\b(hoy|ahora|actualmente|en este momento)\b/.test(text)) {
    return "today";
  }

  return "all";
}

function dateKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Cordoba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

function filterPeriod(items, period) {
  const now = new Date();
  const today = dateKey(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const dayAfter = new Date(now);
  dayAfter.setDate(dayAfter.getDate() + 2);

  const tomorrowKey = dateKey(tomorrow);
  const dayAfterKey = dateKey(dayAfter);

  return items.filter(item => {
    const date = new Date(item.time);
    if (Number.isNaN(date.getTime())) return false;

    const hour = date.getHours();
    const key = dateKey(item.time);

    switch (period) {
      case "today": return key === today;
      case "tomorrow": return key === tomorrowKey;
      case "day_after": return key === dayAfterKey;
      case "morning": return key === today && hour >= 6 && hour < 12;
      case "afternoon": return key === today && hour >= 12 && hour < 20;
      case "night": return key === today && (hour >= 20 || hour < 6);
      case "dawn": return key === today && hour < 6;
      case "weekend": return date.getDay() === 0 || date.getDay() === 6;
      case "next_week": return date > dayAfter;
      default: return true;
    }
  });
}

function number(value) {
  if (value === null || value === undefined || value === "") return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function weatherMatches(item, intent) {
  const code = number(item.weather_code);
  const temp = number(item.temperature_2m);
  const rain = number(item.rain);
  const showers = number(item.showers);
  const precipitation = number(item.precipitation);
  const probability = number(item.precipitation_probability);
  const wind = number(item.wind_speed_10m);
  const gusts = number(item.wind_gusts_10m);
  const uv = number(item.uv_index);
  const humidity = number(item.relative_humidity_2m);
  const visibility = number(item.visibility);
  const cloud = number(item.cloud_cover);

  switch (intent) {
    case "hail": return code === 96 || code === 99;
    case "storm": return code === 95 || code === 96 || code === 99;
    case "drizzle": return code >= 51 && code <= 57;
    case "showers": return (code >= 80 && code <= 82) || (showers ?? 0) > 0;
    case "snow": return (code >= 71 && code <= 77) ||
      (code >= 85 && code <= 86) || (number(item.snowfall) ?? 0) > 0;
    case "freezing": return code >= 56 && code <= 67;
    case "rain": return (code >= 51 && code <= 67) ||
      (code >= 80 && code <= 82) ||
      (precipitation ?? 0) > 0 ||
      (probability ?? 0) >= 50;
    case "heat": return temp !== null && temp >= 30;
    case "cold": return temp !== null && temp <= 5;
    case "feels": return number(item.apparent_temperature) !== null;
    case "humidity": return humidity !== null;
    case "dew": return number(item.dew_point_2m) !== null;
    case "gusts": return gusts !== null && gusts >= 30;
    case "wind": return wind !== null && wind >= 20;
    case "uv": return uv !== null && uv >= 3;
    case "fog": return code === 45 || code === 48 ||
      (visibility !== null && visibility < 1000);
    case "visibility": return visibility !== null;
    case "pressure": return number(item.surface_pressure) !== null;
    case "cloudy": return cloud !== null && cloud >= 75;
    case "clear": return code === 0 || code === 1 ||
      (cloud !== null && cloud <= 15);
    default: return true;
  }
}

const descriptions = {
  hail: "granizo",
  storm: "tormentas",
  drizzle: "llovizna",
  showers: "chaparrones",
  snow: "nieve",
  freezing: "precipitación engelante",
  rain: "lluvia",
  heat: "calor",
  cold: "frío",
  feels: "sensación térmica",
  humidity: "humedad",
  dew: "punto de rocío",
  gusts: "ráfagas",
  wind: "viento",
  uv: "índice UV",
  fog: "niebla",
  visibility: "visibilidad",
  pressure: "presión atmosférica",
  cloudy: "nubosidad",
  clear: "cielo despejado"
};

function describeValue(item, intent) {
  const fields = {
    heat: ["temperature_2m", "°C"],
    cold: ["temperature_2m", "°C"],
    feels: ["apparent_temperature", "°C"],
    humidity: ["relative_humidity_2m", "%"],
    dew: ["dew_point_2m", "°C"],
    wind: ["wind_speed_10m", "km/h"],
    gusts: ["wind_gusts_10m", "km/h"],
    uv: ["uv_index", ""],
    visibility: ["visibility", "metros"],
    pressure: ["surface_pressure", "hPa"],
    rain: ["precipitation_probability", "%"]
  };

  const field = fields[intent];
  if (!field) return "";

  const value = number(item[field[0]]);
  if (value === null) return "";

  return ` Dato previsto: ${value} ${field[1]}.`;
}

function formatTime(value) {
  const date = new Date(value);
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Cordoba",
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function describeGeneral(items) {
  if (!items.length) {
    return "No tengo datos horarios suficientes para ese período.";
  }

  const temperatures = items
    .map(x => number(x.temperature_2m))
    .filter(x => x !== null);

  const probabilities = items
    .map(x => number(x.precipitation_probability))
    .filter(x => x !== null);

  const winds = items
    .map(x => number(x.wind_speed_10m))
    .filter(x => x !== null);

  const parts = [];

  if (temperatures.length) {
    parts.push(
      `temperaturas entre ${Math.min(...temperatures)} y ${Math.max(...temperatures)} °C`
    );
  }

  if (probabilities.length) {
    parts.push(
      `probabilidad máxima de precipitación del ${Math.max(...probabilities)}%`
    );
  }

  if (winds.length) {
    parts.push(`viento de hasta ${Math.max(...winds)} km/h`);
  }

  return parts.length
    ? `Se esperan ${parts.join(", ")}.`
    : "Tengo algunos datos, pero no suficientes para describir el tiempo.";
}

export function generateAnswer(question, analysis) {
  const intent = detectIntent(question);
  const period = detectPeriod(question);

  const items = filterPeriod(analysis.forecast ?? [], period);

  if (intent === "general") {
    return {
      intent,
      period,
      message: describeGeneral(items)
    };
  }

  const matches = items.filter(item => weatherMatches(item, intent));

  if (!matches.length) {
    return {
      intent,
      period,
      events: [],
      message: `No encuentro ${descriptions[intent]} en los datos del período consultado. Esto no significa que sea imposible que ocurra.`
    };
  }

  const first = matches[0];

  return {
    intent,
    period,
    events: matches,
    message: `${descriptions[intent]}: ${formatTime(first.time)}.${describeValue(first, intent)}`
  };
}
