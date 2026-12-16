
const intents = {
  rain: ["lluvia", "llover", "llueve", "llovera", "precipitacion"],
  storm: ["tormenta", "tormentas", "truenos", "tormentoso"],
  heat: ["calor", "caliente", "temperatura alta"],
  cold: ["frio", "helada", "heladas"]
};

function normalize(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function detectIntent(question) {
  const text = normalize(question);

  for (const [intent, words] of Object.entries(intents)) {
    if (words.some(word => text.includes(word))) {
      return intent;
    }
  }

  return "general";
}

export function generateAnswer(question, analysis) {
  const intent = detectIntent(question);

  if (intent === "general") {
    return {
      message:
        "Soy Clima G Intelligence. Puedo analizar lluvia, tormentas, calor y frío usando los pronósticos disponibles en Clima G.",
      intent
    };
  }

  const matches = analysis.events.filter(
    event => event.type === intent
  );

  if (matches.length === 0) {
    return {
      message:
        "No encuentro un evento de este tipo en los datos de pronóstico recibidos. Esto no significa que sea imposible que ocurra.",
      intent,
      events: []
    };
  }

  const first = matches[0];

  let message = "";

  if (intent === "rain") {
    message = `Clima G Intelligence detectó una posibilidad de lluvia para ${first.time}.`;
  } else if (intent === "storm") {
    message = `El pronóstico indica condiciones de tormenta para ${first.time}.`;
  } else if (intent === "heat") {
    message = `Se pronostica una temperatura de ${first.temperature} °C o superior para ${first.time}.`;
  } else if (intent === "cold") {
    message = `Se pronostica una temperatura de ${first.temperature} °C o inferior para ${first.time}.`;
  }

  return {
    message,
    intent,
    events: matches,
    reason: first.reason
  };
}

