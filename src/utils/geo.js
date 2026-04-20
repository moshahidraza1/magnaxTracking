function normalizePolygon(coordinates) {
  if (!Array.isArray(coordinates) || coordinates.length < 3) {
    return [];
  }
  const points = coordinates.map((point) => ({
    latitude: Number(point.latitude),
    longitude: Number(point.longitude),
  }));
  const first = points[0];
  const last = points[points.length - 1];
  if (first.latitude !== last.latitude || first.longitude !== last.longitude) {
    points.push(first);
  }
  return points;
}

function pointInPolygon(latitude, longitude, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].longitude;
    const yi = polygon[i].latitude;
    const xj = polygon[j].longitude;
    const yj = polygon[j].latitude;

    const intersect =
      yi > latitude !== yj > latitude &&
      longitude < ((xj - xi) * (latitude - yi)) / (yj - yi + Number.EPSILON) + xi;

    if (intersect) {
      inside = !inside;
    }
  }
  return inside;
}

function toWktPolygon(coordinates) {
  const normalized = normalizePolygon(coordinates);
  const path = normalized.map((point) => `${point.longitude} ${point.latitude}`).join(', ');
  return `POLYGON((${path}))`;
}

export { normalizePolygon, pointInPolygon, toWktPolygon };
