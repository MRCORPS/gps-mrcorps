/* GPS Jalan - Live Tracker
   Gratis, tanpa backend. Data rute disimpan di localStorage perangkat.
*/
const els = {
  gpsDot: document.getElementById('gpsDot'),
  gpsStatus: document.getElementById('gpsStatus'),
  lastUpdate: document.getElementById('lastUpdate'),
  accuracy: document.getElementById('accuracy'),
  speed: document.getElementById('speed'),
  distance: document.getElementById('distance'),
  points: document.getElementById('points'),
  coordsText: document.getElementById('coordsText'),
  currentBtn: document.getElementById('currentBtn'),
  startBtn: document.getElementById('startBtn'),
  stopBtn: document.getElementById('stopBtn'),
  savePointBtn: document.getElementById('savePointBtn'),
  clearBtn: document.getElementById('clearBtn'),
  centerBtn: document.getElementById('centerBtn'),
  copyCoordsBtn: document.getElementById('copyCoordsBtn'),
  shareBtn: document.getElementById('shareBtn'),
  exportGpxBtn: document.getElementById('exportGpxBtn'),
  exportJsonBtn: document.getElementById('exportJsonBtn'),
  importBtn: document.getElementById('importBtn'),
  importFile: document.getElementById('importFile'),
  highAccuracyToggle: document.getElementById('highAccuracyToggle'),
  autoCenterToggle: document.getElementById('autoCenterToggle'),
  installBtn: document.getElementById('installBtn'),
  toast: document.getElementById('toast')
};

const state = {
  watchId: null,
  lastPosition: null,
  route: [],
  savedPoints: [],
  marker: null,
  accuracyCircle: null,
  routeLine: null,
  mapReady: false,
  deferredPrompt: null
};

const STORAGE_KEY = 'gps-jalan-v1';

const map = L.map('map', { zoomControl: true }).setView([-6.2, 106.816666], 12);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);
state.routeLine = L.polyline([], { weight: 5, opacity: 0.85 }).addTo(map);
state.mapReady = true;

function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  window.clearTimeout(toast._t);
  toast._t = window.setTimeout(() => els.toast.classList.remove('show'), 2200);
}

function setStatus(text, mode = 'idle') {
  els.gpsStatus.textContent = text;
  els.gpsDot.className = `dot ${mode}`;
}

function options() {
  return {
    enableHighAccuracy: els.highAccuracyToggle.checked,
    maximumAge: 2000,
    timeout: 15000
  };
}

function formatNum(value, digits = 6) {
  return Number(value).toFixed(digits);
}

function haversineMeters(a, b) {
  const R = 6371000;
  const toRad = deg => deg * Math.PI / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function routeDistance() {
  if (state.route.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < state.route.length; i += 1) total += haversineMeters(state.route[i - 1], state.route[i]);
  return total;
}

function formatDistance(meters) {
  if (meters >= 1000) return `${(meters / 1000).toFixed(2)} km`;
  return `${Math.round(meters)} m`;
}

function calculateSpeedKmh(point) {
  if (point.speed !== null && point.speed !== undefined && !Number.isNaN(point.speed)) {
    return point.speed * 3.6;
  }
  const prev = state.route[state.route.length - 2];
  if (!prev) return null;
  const seconds = (point.timestamp - prev.timestamp) / 1000;
  if (seconds <= 0) return null;
  return (haversineMeters(prev, point) / seconds) * 3.6;
}

function saveLocal() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ route: state.route, savedPoints: state.savedPoints }));
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    state.route = Array.isArray(data.route) ? data.route : [];
    state.savedPoints = Array.isArray(data.savedPoints) ? data.savedPoints : [];
    updateRouteLine();
    updateStats();
    if (state.route.length) centerMap();
  } catch (error) {
    console.warn(error);
  }
}

function updateRouteLine() {
  state.routeLine.setLatLngs(state.route.map(p => [p.lat, p.lng]));
}

function updateStats(point = state.lastPosition) {
  els.points.textContent = String(state.route.length + state.savedPoints.length);
  els.distance.textContent = formatDistance(routeDistance());
  if (!point) return;
  els.accuracy.textContent = `${Math.round(point.accuracy)} m`;
  const spd = calculateSpeedKmh(point);
  els.speed.textContent = spd === null ? '-' : `${spd.toFixed(1)} km/j`;
  els.coordsText.textContent = `${formatNum(point.lat)}, ${formatNum(point.lng)}`;
  els.lastUpdate.textContent = new Date(point.timestamp).toLocaleString('id-ID');
}

function positionToPoint(position) {
  const c = position.coords;
  return {
    lat: c.latitude,
    lng: c.longitude,
    accuracy: c.accuracy,
    altitude: c.altitude,
    altitudeAccuracy: c.altitudeAccuracy,
    heading: c.heading,
    speed: c.speed,
    timestamp: position.timestamp || Date.now()
  };
}

function drawPoint(point, addToRoute = true) {
  state.lastPosition = point;
  const latLng = [point.lat, point.lng];

  if (!state.marker) {
    state.marker = L.marker(latLng).addTo(map).bindPopup('Posisi Anda');
  } else {
    state.marker.setLatLng(latLng);
  }

  if (!state.accuracyCircle) {
    state.accuracyCircle = L.circle(latLng, { radius: point.accuracy || 0, weight: 1, fillOpacity: 0.12 }).addTo(map);
  } else {
    state.accuracyCircle.setLatLng(latLng).setRadius(point.accuracy || 0);
  }

  if (addToRoute) {
    const last = state.route[state.route.length - 1];
    const shouldAdd = !last || haversineMeters(last, point) >= 2 || (point.timestamp - last.timestamp) > 8000;
    if (shouldAdd) state.route.push(point);
    updateRouteLine();
    saveLocal();
  }

  updateStats(point);
  if (els.autoCenterToggle.checked) map.setView(latLng, Math.max(map.getZoom(), 16));
}

function handleError(error) {
  console.warn(error);
  setStatus('GPS bermasalah', 'error');
  const messages = {
    1: 'Izin lokasi ditolak. Aktifkan izin lokasi browser/HP.',
    2: 'Posisi tidak tersedia. Coba di area terbuka dan nyalakan GPS.',
    3: 'GPS timeout. Coba ulangi beberapa detik lagi.'
  };
  toast(messages[error.code] || 'Terjadi error GPS.');
}

function requireGeo() {
  if (!('geolocation' in navigator)) {
    toast('Browser ini belum mendukung GPS.');
    return false;
  }
  return true;
}

function getCurrent() {
  if (!requireGeo()) return;
  setStatus('Mengambil posisi...', 'idle');
  navigator.geolocation.getCurrentPosition(pos => {
    setStatus('Posisi ditemukan', 'live');
    drawPoint(positionToPoint(pos), false);
  }, handleError, options());
}

function startTracking() {
  if (!requireGeo()) return;
  if (state.watchId !== null) return;
  setStatus('GPS berjalan...', 'live');
  els.startBtn.disabled = true;
  els.stopBtn.disabled = false;
  state.watchId = navigator.geolocation.watchPosition(pos => {
    setStatus('GPS berjalan...', 'live');
    drawPoint(positionToPoint(pos), true);
  }, handleError, options());
}

function stopTracking() {
  if (state.watchId !== null) {
    navigator.geolocation.clearWatch(state.watchId);
    state.watchId = null;
  }
  setStatus('GPS berhenti', 'idle');
  els.startBtn.disabled = false;
  els.stopBtn.disabled = true;
  saveLocal();
}

function centerMap() {
  const point = state.lastPosition || state.route[state.route.length - 1];
  if (!point) return toast('Belum ada posisi.');
  map.setView([point.lat, point.lng], Math.max(map.getZoom(), 17));
}

function saveManualPoint() {
  const p = state.lastPosition;
  if (!p) return toast('Ambil posisi dulu.');
  state.savedPoints.push({ ...p, label: `Titik ${state.savedPoints.length + 1}` });
  L.marker([p.lat, p.lng]).addTo(map).bindPopup(`Titik tersimpan ${state.savedPoints.length}`);
  saveLocal();
  updateStats(p);
  toast('Titik berhasil disimpan.');
}

function copyCoords() {
  const text = els.coordsText.textContent;
  if (!text || text === '-') return toast('Belum ada koordinat.');
  navigator.clipboard?.writeText(text).then(() => toast('Koordinat disalin.')).catch(() => toast('Gagal copy koordinat.'));
}

function shareMaps() {
  const p = state.lastPosition;
  if (!p) return toast('Belum ada posisi.');
  const url = `https://www.google.com/maps?q=${p.lat},${p.lng}`;
  if (navigator.share) {
    navigator.share({ title: 'Lokasi GPS', text: 'Lokasi saya saat ini', url }).catch(() => {});
  } else {
    navigator.clipboard?.writeText(url);
    toast('Link Google Maps disalin.');
  }
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function exportJson() {
  const payload = { exportedAt: new Date().toISOString(), route: state.route, savedPoints: state.savedPoints };
  downloadFile(`gps-route-${Date.now()}.json`, JSON.stringify(payload, null, 2), 'application/json');
}

function escapeXml(value) {
  return String(value).replace(/[<>&'\"]/g, char => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[char]));
}

function exportGpx() {
  if (!state.route.length) return toast('Rute masih kosong.');
  const trkpts = state.route.map(p => `    <trkpt lat="${p.lat}" lon="${p.lng}"><time>${new Date(p.timestamp).toISOString()}</time></trkpt>`).join('\n');
  const wpts = state.savedPoints.map((p, i) => `  <wpt lat="${p.lat}" lon="${p.lng}"><name>${escapeXml(p.label || `Titik ${i + 1}`)}</name></wpt>`).join('\n');
  const gpx = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="GPS Jalan" xmlns="http://www.topografix.com/GPX/1/1">\n${wpts}\n  <trk><name>GPS Jalan Route</name><trkseg>\n${trkpts}\n  </trkseg></trk>\n</gpx>`;
  downloadFile(`gps-route-${Date.now()}.gpx`, gpx, 'application/gpx+xml');
}

function importJsonFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!Array.isArray(data.route)) throw new Error('Format route tidak valid');
      state.route = data.route;
      state.savedPoints = Array.isArray(data.savedPoints) ? data.savedPoints : [];
      state.lastPosition = state.route[state.route.length - 1] || null;
      updateRouteLine();
      updateStats();
      saveLocal();
      centerMap();
      toast('Data JSON berhasil diimport.');
    } catch (error) {
      toast('File JSON tidak valid.');
    }
  };
  reader.readAsText(file);
}

function clearRoute() {
  if (!confirm('Reset rute dan titik tersimpan di perangkat ini?')) return;
  state.route = [];
  state.savedPoints = [];
  state.lastPosition = null;
  if (state.marker) map.removeLayer(state.marker);
  if (state.accuracyCircle) map.removeLayer(state.accuracyCircle);
  state.marker = null;
  state.accuracyCircle = null;
  updateRouteLine();
  saveLocal();
  els.accuracy.textContent = '-';
  els.speed.textContent = '-';
  els.distance.textContent = '0 m';
  els.points.textContent = '0';
  els.coordsText.textContent = '-';
  els.lastUpdate.textContent = '-';
  toast('Rute direset.');
}

els.currentBtn.addEventListener('click', getCurrent);
els.startBtn.addEventListener('click', startTracking);
els.stopBtn.addEventListener('click', stopTracking);
els.centerBtn.addEventListener('click', centerMap);
els.savePointBtn.addEventListener('click', saveManualPoint);
els.clearBtn.addEventListener('click', clearRoute);
els.copyCoordsBtn.addEventListener('click', copyCoords);
els.shareBtn.addEventListener('click', shareMaps);
els.exportGpxBtn.addEventListener('click', exportGpx);
els.exportJsonBtn.addEventListener('click', exportJson);
els.importBtn.addEventListener('click', () => els.importFile.click());
els.importFile.addEventListener('change', event => {
  const file = event.target.files?.[0];
  if (file) importJsonFile(file);
  event.target.value = '';
});

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  state.deferredPrompt = event;
  els.installBtn.classList.remove('hidden');
});
els.installBtn.addEventListener('click', async () => {
  if (!state.deferredPrompt) return;
  state.deferredPrompt.prompt();
  await state.deferredPrompt.userChoice;
  state.deferredPrompt = null;
  els.installBtn.classList.add('hidden');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(console.warn));
}

loadLocal();
setStatus('Belum aktif', 'idle');
