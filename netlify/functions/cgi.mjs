
import { askCGI, CGI_VERSION } from "../../cgi/core.mjs";

export default async (request) => {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };

  if (request.method === "GET") {
    return new Response(JSON.stringify({
      name: "Clima G Intelligence",
      version: CGI_VERSION,
      status: "online",
      externalAI: false
    }), { status: 200, headers });
  }

  if (request.method !== "POST") {
    return new Response(JSON.stringify({
      error: "Método no permitido."
    }), { status: 405, headers });
  }

  try {
    const body = await request.json();

    const result = askCGI(body.question, body.weather);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers
    });
  } catch (error) {
    return new Response(JSON.stringify({
      error: error.message || "Error interno de CGI."
    }), {
      status: 400,
      headers
    });
  }
};

