import { createHash } from "node:crypto";

export function hashAccessToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function extraerBearerToken(request) {
  const authorization = request?.headers?.get?.("authorization") || "";
  const match = /^Bearer ([a-f0-9]{64})$/.exec(authorization);
  return match?.[1] || null;
}

export function claveUbicacion(latitude, longitude) {
  return `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
}

export function ubicacionRegistrada(dispositivo, latitude, longitude) {
  const locations = Array.isArray(dispositivo?.locations)
    ? dispositivo.locations
    : Number.isFinite(dispositivo?.latitude) && Number.isFinite(dispositivo?.longitude)
      ? [{ latitude: dispositivo.latitude, longitude: dispositivo.longitude }]
      : [];
  const key = claveUbicacion(latitude, longitude);
  return locations.some(location => {
    const lat = Number(location?.latitude);
    const lon = Number(location?.longitude);
    return Number.isFinite(lat) &&
      Number.isFinite(lon) &&
      claveUbicacion(lat, lon) === key;
  });
}
