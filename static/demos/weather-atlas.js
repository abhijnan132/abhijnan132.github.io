const forecasts = new Map([
  ["bengaluru", {
    city: "Bengaluru", conditions: "Partly cloudy", current: 25,
    hours: [25, 26, 27, 26, 24, 22],
    days: [[18, 27], [19, 28], [18, 26], [18, 27], [19, 27], [18, 26], [18, 25]],
  }],
  ["mangaluru", {
    city: "Mangaluru", conditions: "Light rain", current: 29,
    hours: [29, 30, 30, 29, 28, 26],
    days: [[24, 30], [23, 30], [24, 31], [25, 30], [24, 29], [24, 30], [23, 31]],
  }],
  ["mumbai", {
    city: "Mumbai", conditions: "Sunny", current: 31,
    hours: [31, 32, 33, 32, 30, 28],
    days: [[23, 33], [22, 32], [22, 31], [23, 31], [22, 32], [23, 33], [24, 33]],
  }],
]);

const units = document.querySelector("#units");
const message = document.querySelector("#message");
let selected = forecasts.get("bengaluru");
const defaultPlace = {name: "Bengaluru", country: "India", latitude: 12.97, longitude: 77.59};
const matches = document.querySelector("#matches");
const matchesLabel = document.querySelector("#matches-label");
const sampleButton = document.querySelector("#sample");
const retryButton = document.querySelector("#retry");
const cache = new Map();
let places = [];
let place = defaultPlace;
let lastLiveAction = () => loadForecast(place);
let operation = 0;

function temperature(celsius) {
  if (!Number.isFinite(celsius)) return "Unavailable";
  const value = units.value === "F" ? Math.round(celsius * 9 / 5 + 32) : celsius;
  return value + " °" + units.value;
}

function fillList(selector, rows) {
  const list = document.querySelector(selector);
  list.replaceChildren();
  for (const [label, value] of rows) {
    const item = document.createElement("li");
    const heading = document.createElement("strong");
    heading.textContent = label;
    item.append(heading, value);
    list.append(item);
  }
}

function renderForecast() {
  document.querySelector("#source-label").textContent = selected.dayLabels ? "Live forecast" : "Fixed sample data";
  document.querySelector("#city").textContent = selected.city;
  document.querySelector("#conditions").textContent =
    temperature(selected.current) + " · " + selected.conditions;
  fillList("#hours", selected.hours.map((value, index) => [
    selected.hourLabels?.[index] ?? (index === 5 ? "00:00 next day" : String(9 + index * 3).padStart(2, "0") + ":00"),
    temperature(value),
  ]));
  fillList("#days", selected.days.map(([low, high], index) =>
    [selected.dayLabels?.[index] ?? "Day " + (index + 1), temperature(low) + " to " + temperature(high)]));
}

function placeName(location) {
  return [...new Set([location.name, location.admin1, location.country].filter(Boolean))].join(", ");
}

async function requestJson(host, path, parameters) {
  const url = new URL(path, host);
  url.search = new URLSearchParams(parameters);
  const cached = cache.get(url.href);
  if (cached && Date.now() - cached.time < 300000) return cached.data;
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Weather service rejected the request.");
  const data = await response.json();
  cache.set(url.href, {data, time: Date.now()});
  return data;
}

function condition(code) {
  if (code === 0) return "Clear";
  if (code === 1 || code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 71 && code <= 77 || code >= 85 && code <= 86) return "Snow";
  if (code >= 95 && code <= 99) return "Thunderstorms";
  if (code >= 61 && code <= 67 || code >= 80 && code <= 82) return "Rain";
  return "Conditions unavailable";
}

function showSample(city) {
  const aliases = {bangalore: "bengaluru", mangalore: "mangaluru", bombay: "mumbai"};
  const normalized = city.toLowerCase();
  selected = forecasts.get(Object.hasOwn(aliases, normalized) ? aliases[normalized] : normalized) ??
    forecasts.get("bengaluru");
  renderForecast();
  message.textContent = "Fixed sample forecast for " + selected.city + ".";
}

async function loadForecast(location) {
  place = location;
  lastLiveAction = () => loadForecast(location);
  const active = ++operation;
  message.textContent = "Loading live forecast for " + location.name + "…";
  try {
    const data = await requestJson("https://api.open-meteo.com", "/v1/forecast", {
      latitude: location.latitude, longitude: location.longitude,
      current: "temperature_2m,weather_code", hourly: "temperature_2m",
      daily: "temperature_2m_min,temperature_2m_max", forecast_days: 7, timezone: "auto",
    });
    if (active !== operation) return;
    if (!data.current || !data.hourly?.time || !data.daily?.time) throw new Error("Incomplete forecast");
    const start = data.hourly.time.findIndex((time) => time >= data.current.time.slice(0, 13) + ":00");
    if (start < 0) throw new Error("Hourly forecast unavailable");
    selected = {
      city: placeName(location), current: data.current.temperature_2m,
      conditions: condition(data.current.weather_code),
      hours: data.hourly.temperature_2m.slice(start, start + 24),
      hourLabels: data.hourly.time.slice(start, start + 24).map((time) => time.replace("T", " · ")),
      days: data.daily.time.map((_, i) => [data.daily.temperature_2m_min[i], data.daily.temperature_2m_max[i]]),
      dayLabels: data.daily.time,
    };
    renderForecast();
    message.textContent = "Live forecast · Local time in " + data.timezone + ".";
  } catch {
    if (active !== operation) return;
    showSample(location.name);
    message.textContent += " Live forecast is unavailable. Use Reload live forecast to retry.";
  }
}

async function search(query) {
  lastLiveAction = () => search(query);
  const active = ++operation;
  matchesLabel.hidden = true;
  message.textContent = "Searching for " + query + "…";
  try {
    const data = await requestJson("https://geocoding-api.open-meteo.com", "/v1/search", {
      name: query, count: 8, language: "en",
    });
    if (active !== operation) return;
    places = data.results ?? [];
    if (!places.length) {
      message.textContent = "No cities found for " + query + ". Try a different city name.";
      return;
    }
    matches.replaceChildren(...places.map((result, index) => new Option(placeName(result), String(index))));
    matchesLabel.hidden = places.length === 1;
    await loadForecast(places[0]);
  } catch {
    if (active === operation) {
      showSample(query);
      message.textContent += " Live city search is unavailable. Use Reload live forecast to retry.";
    }
  }
}

document.querySelector("#search").addEventListener("submit", (event) => {
  event.preventDefault();
  const query = document.querySelector("#query").value.trim();
  if (query.length < 2) {
    message.textContent = "Enter at least two characters.";
    return;
  }
  search(query);
});
matches.addEventListener("change", () => loadForecast(places[Number(matches.value)]));
retryButton.addEventListener("click", () => lastLiveAction());
sampleButton.addEventListener("click", () => {
  ++operation;
  showSample(document.querySelector("#query").value.trim() || place.name);
});
units.addEventListener("change", renderForecast);
showSample(defaultPlace.name);
loadForecast(defaultPlace);
