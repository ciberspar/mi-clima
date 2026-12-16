const intents = {
  rain: ["lluvia", "llover", "llueve", "llovera", "precipitacion", "paraguas"],
  storm: ["tormenta", "tormentas", "truenos", "tormentoso"],
  fog: ["niebla", "neblina", "bruma"],
  snow: ["nieve", "nevar", "nevando"],
  hail: ["granizo", "granizada", "graniso", "piedra", "piedras"],
  freezing: ["engelante", "hielo"],
  heat: ["calor", "caliente", "temperatura alta"],
  cold: ["frio", "helada", "heladas"],
  humidity: ["humedad", "humedo"],
  wind: ["viento", "ventoso"],
  gusts: ["rafagas"],
  uv: ["uv", "ultravioleta", "radiacion solar"],
  clear: ["despejado", "sol", "soleado"],
  cloudy: ["nublado", "nubosidad", "nubes"],
  pressure: ["presion atmosferica", "presion"],
  feels: ["sensacion termica", "sensacion"],
  visibility: ["visibilidad", "visible"],
  hottest_day: ["dia de mas calor", "dia mas caluroso", "mas calor", "mayor temperatura", "temperatura maxima de la semana"]
};

function normalize(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function detectPeriod(text) {
  if (/\b(manana|por la manana)\b/.test(text)) return "morning";
  if (/\b(tarde|por la tarde)\b/.test(text)) return "afternoon";
  if (/\b(noche|esta noche|por la noche)\b/.test(text)) return "night";
  if (/\b(madrugada)\b/.test(text)) return "dawn";
  return "all";
}

function detectIntent(question) {
  const text = normalize(question);
  const hottestWords = intents.hottest_day;
  if (hottestWords.some(word => text.includes(word))) return "hottest_day";

  for (const [intent, words] of Object.entries(intents)) {
    if (words.some(word => text.includes(word))) return intent;
  }
  if (/\b(que tiempo|como estara|como va a estar|que clima|pronostico)\b/.test(text)) {
    return "general";
  }
  return "general";
}

function selectPeriod(forecast, period) {
  if (period === "all") return forecast;
  return forecast.filter(item => {
    const date = new Date(item.time);
    if (Number.isNaN(date.getTime())) return false;
    const hour = date.getHours();
    if (period === "morning") return hour >= 6 && hour < 12;
    if (period === "afternoon") return hour >= 12 && hour < 20;
    if (period === "night") return hour >= 20 || hour < 6;
    if (period === "dawn") return hour >= 0 && hour < 6;
    return true;
  });
}

function describeGeneral(items) {
  if (!items.length) {
    return "No tengo pronósticos horarios disponibles para ese período.";
  }

  const valid = items.filter(x => Number.isFinite(Number(x.temperature_2m)));
  const temps = valid.map(x => Number(x.temperature_2m));
  const min = temps.length ? Math.min(...temps) : null;
  const max = temps.length ? Math.max(...temps) : null;
  const rainy = items.filter(x =>
    Number(x.precipitation_probability) >= 50 ||
    Number(x.precipitation) >= 1
  );
  const cloudy = items.filter(x => Number(x.cloud_cover) >= 75);
  const windy = items.filter(x => Number(x.wind_speed_10m) >= 30);

  const parts = [];
  if (min !== null) parts.push(`temperaturas entre ${min} y ${max} °C`);
  if (rainy.length) parts.push(`posibilidad de lluvia en ${rainy.length} horarios`);
  if (cloudy.length) parts.push(`nubosidad elevada en ${cloudy.length} horarios`);
  if (windy.length) parts.push(`viento de 30 km/h o más en ${windy.length} horarios`);

  if (!parts.length) {
    return "Tengo datos horarios, pero no suficientes variables para describir el tiempo.";
  }
  return `Para ese período se esperan ${parts.join("; ")}.`;
}

export function generateAnswer(question, analysis) {
  const text = normalize(question);
  const intent = detectIntent(question);
  const period = detectPeriod(text);
  const items = selectPeriod(analysis.forecast ?? [], period);

  const labels = {
    rain: "lluvia", storm: "tormentas", fog: "niebla",
    snow: "nieve", hail: "granizo", freezing: "precipitación engelante",
    heat: "calor", cold: "frío", humidity: "humedad",
    wind: "viento", gusts: "ráfagas", uv: "radiación UV",
    clear: "cielo despejado", cloudy: "nubosidad"
  };

  if (intent === "hottest_day") {
    const daily = new Map();

    for (const item of analysis.forecast ?? []) {
      const temperature = Number(item.temperature_2m);
      const date = String(item.time ?? "").slice(0, 10);

      if (!date || !Number.isFinite(temperature)) continue;

      const previous = daily.get(date);
      if (!previous || temperature > previous.max) {
        daily.set(date, { date, max: temperature });
      }
    }

    const days = [...daily.values()].sort((a, b) => b.max - a.max);

    if (!days.length) {
      return {
        intent, period,
        message: "No tengo suficientes temperaturas para comparar los días."
      };
    }

    const hottest = days[0];
    const date = new Date(`${hottest.date}T12:00:00`);
    const dayName = new Intl.DateTimeFormat("es-AR", {
      weekday: "long", day: "numeric", month: "long"
    }).format(date);

    return {
      intent, period,
      message: `El día más caluroso del pronóstico será el ${dayName}, con una máxima prevista de ${hottest.max} °C.`
    };
  }

  if (intent === "general") {
    const periodName = {
      morning: "la mañana", afternoon: "la tarde",
      night: "la noche", dawn: "la madrugada", all: "el período consultado"
    }[period];
    return {
      intent, period,
      message: `Pronóstico para ${periodName}: ${describeGeneral(items)}`
    };
  }

  if (intent === "pressure" || intent === "feels" || intent === "visibility") {
    const field = {
      pressure: "surface_pressure",
      feels: "apparent_temperature",
      visibility: "visibility"
    }[intent];
    const current = analysis.current[field];
    const units = intent === "pressure" ? "hPa" :
      intent === "feels" ? "°C" : "metros";
    if (current === null || current === undefined) {
      return { intent, period, message: `No tengo el dato actual de ${labels[intent] ?? intent}.` };
    }
    return { intent, period, message: `El dato actual de ${labels[intent] ?? intent} es ${current} ${units}.` };
  }

  const matches = analysis.events.filter(event =>
    event.type === intent && items.some(item => item.time === event.timestamp)
  );

  if (!matches.length) {
    return {
      intent, period, events: [],
      message: `No encuentro ${labels[intent] ?? intent} en el pronóstico de ese período. Esto no garantiza que sea imposible que ocurra.`
    };
  }

  const first = matches[0];
  let detail = "";

  if (intent === "rain" && first.probability !== null) {
    detail = ` Probabilidad: ${first.probability}%.`;
  } else if (intent === "heat" || intent === "cold") {
    detail = ` Temperatura: ${first.temperature} °C.`;
  } else if (intent === "fog" && first.visibility !== undefined) {
    detail = ` Visibilidad: ${first.visibility} metros.`;
  } else if (intent === "humidity") {
    detail = ` Humedad: ${first.humidity}%.`;
  } else if (intent === "wind") {
    detail = ` Viento: ${first.wind} km/h.`;
  } else if (intent === "gusts") {
    detail = ` Ráfagas: ${first.gusts} km/h.`;
  } else if (intent === "uv") {
    detail = ` Índice UV: ${first.uv}.`;
  }

  return {
    intent, period, events: matches,
    reason: first.reason,
    message: `${labels[intent] ?? intent}: ${first.time}.${detail}`
  };
}
