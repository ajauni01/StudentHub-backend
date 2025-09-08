const express = require('express');
const router = express.Router();

/*
 * Intra Campus Navigation route
 *
 * In a production environment this endpoint would integrate with a geospatial
 * service such as Esri to provide wayfinding between two points on campus. In
 * this MVP we simply return a placeholder path. Clients can replace this
 * logic with a call to an external API if desired.
 */

router.get('/', async (req, res) => {
  const { origin, destination } = req.query;
  if (!origin || !destination) {
    return res.status(400).json({ error: 'origin and destination parameters are required' });
  }
  /*
   * Hybrid navigation implementation.
   *
   * The campus portion uses a static graph with approximate lat/lng coordinates.
   * If both origin and destination are known campus nodes we compute the
   * shortest path via Dijkstra and return simple directions.
   * Otherwise we delegate to the Google Directions API.  When using Google
   * we accept arbitrary addresses or lat,lng strings; for campus nodes we
   * convert to their coordinates.  Set a GOOGLE_API_KEY environment
   * variable on the server to enable this functionality.  If the key is
   * missing the route will return an error for off‑campus requests.
   */
  // Define campus graph of walkways with distances in metres
  const campusGraph = {
    'Student Center': { Library: 150, Gym: 200 },
    Library: { 'Student Center': 150, 'Science Building': 100, DormA: 250 },
    'Science Building': { Library: 100, 'Business Building': 120 },
    DormA: { Library: 250, 'Dining Hall': 80 },
    'Dining Hall': { DormA: 80, Gym: 150 },
    Gym: { 'Student Center': 200, 'Dining Hall': 150 },
    'Business Building': { 'Science Building': 120, DormB: 180 },
    DormB: { 'Business Building': 180 },
  };
  // Approximate coordinates for each campus node
  const campusCoords = {
    'Student Center': { lat: 42.243407, lng: -97.014344 },
    Library: { lat: 42.243734, lng: -97.01484 },
    'Science Building': { lat: 42.244177, lng: -97.013663 },
    DormA: { lat: 42.245009, lng: -97.015038 },
    'Dining Hall': { lat: 42.244731, lng: -97.015432 },
    Gym: { lat: 42.243095, lng: -97.014602 },
    'Business Building': { lat: 42.244031, lng: -97.013208 },
    DormB: { lat: 42.245114, lng: -97.014474 },
  };
  const isCampusNode = (name) => !!campusGraph[name];
  // Dijkstra's algorithm for on‑campus routing
  function dijkstra(start, end) {
    const distances = {};
    const previous = {};
    const queue = new Set(Object.keys(campusGraph));
    queue.forEach((node) => {
      distances[node] = Infinity;
      previous[node] = null;
    });
    distances[start] = 0;
    while (queue.size > 0) {
      let current = null;
      for (const node of queue) {
        if (current === null || distances[node] < distances[current]) {
          current = node;
        }
      }
      if (current === end) break;
      queue.delete(current);
      const neighbors = campusGraph[current] || {};
      for (const neighbor in neighbors) {
        if (!queue.has(neighbor)) continue;
        const alt = distances[current] + neighbors[neighbor];
        if (alt < distances[neighbor]) {
          distances[neighbor] = alt;
          previous[neighbor] = current;
        }
      }
    }
    const path = [];
    let curr = end;
    while (curr) {
      path.unshift(curr);
      curr = previous[curr];
    }
    return { path, totalDistance: distances[end] };
  }
  // If both start and end are campus nodes, use campus graph
  if (isCampusNode(origin) && isCampusNode(destination)) {
    const { path, totalDistance } = dijkstra(origin, destination);
    if (!path || path.length === 0 || path[0] !== origin || path[path.length - 1] !== destination) {
      return res.status(404).json({ error: 'No path found between origin and destination' });
    }
    const instructions = [];
    for (let i = 0; i < path.length; i++) {
      if (i === 0) {
        instructions.push(`Start at ${path[i]}`);
      } else {
        const from = path[i - 1];
        const to = path[i];
        const distance = campusGraph[from][to];
        instructions.push(`Proceed ${distance} metres to ${to}`);
      }
    }
    instructions.push(`Total distance: ${totalDistance} metres`);
    return res.json({ origin, destination, path, instructions });
  }
  // Otherwise fallback to Google Directions API
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Google API key not configured on server' });
  }
  // Convert campus locations to coordinates; pass through other strings as provided
  const originParam = isCampusNode(origin)
    ? `${campusCoords[origin].lat},${campusCoords[origin].lng}`
    : origin;
  const destParam = isCampusNode(destination)
    ? `${campusCoords[destination].lat},${campusCoords[destination].lng}`
    : destination;
  try {
    const https = require('https');
    const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(
      originParam
    )}&destination=${encodeURIComponent(destParam)}&mode=walking&key=${apiKey}`;
    const data = await new Promise((resolve, reject) => {
      https
        .get(url, (resp) => {
          let raw = '';
          resp.on('data', (chunk) => {
            raw += chunk;
          });
          resp.on('end', () => {
            try {
              resolve(JSON.parse(raw));
            } catch (e) {
              reject(e);
            }
          });
        })
        .on('error', (err) => reject(err));
    });
    if (!data || data.status !== 'OK' || !data.routes || data.routes.length === 0) {
      return res.status(502).json({ error: 'Failed to get route from Google' });
    }
    const leg = data.routes[0].legs[0];
    const steps = leg.steps || [];
    const instructions = [];
    instructions.push(`Start at ${origin}`);
    steps.forEach((step) => {
      // Remove HTML tags from instructions
      const clean = step.html_instructions.replace(/<[^>]+>/g, '');
      const distText = step.distance.text;
      instructions.push(`${clean} (${distText})`);
    });
    instructions.push(`Total distance: ${leg.distance.text}`);
    instructions.push(`Estimated time: ${leg.duration.text}`);
    return res.json({ origin, destination, instructions, route: data.routes[0] });
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: 'Error contacting Google Directions API' });
  }
});

module.exports = router;