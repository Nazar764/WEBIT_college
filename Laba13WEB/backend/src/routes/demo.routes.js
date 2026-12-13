const express = require('express');
const seedData = require('../../data/sensors.json');

const router = express.Router();
let sensors = seedData.map((item, index) => ({
  ...item,
  _id: (index + 1).toString(16).padStart(24, '0'),
  id: (index + 1).toString(16).padStart(24, '0'),
  updatedAt: item.createdAt
}));

function bad(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

function paginateQuery(query) {
  const page = Math.min(10000, Math.max(1, Number(query.page || 1) || 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit || 100) || 100));
  return { page, limit };
}

function matches(sensor, query) {
  if (query.status && sensor.status !== query.status) return false;
  if (query.location && sensor.location !== query.location) return false;
  if (query.isOnline !== undefined && sensor.isOnline !== (query.isOnline === 'true')) return false;
  if (query.minBattery !== undefined && sensor.batteryLevel < Number(query.minBattery)) return false;
  if (query.maxBattery !== undefined && sensor.batteryLevel > Number(query.maxBattery)) return false;
  if (query.minNoise !== undefined && sensor.noiseLevel < Number(query.minNoise)) return false;
  if (query.maxNoise !== undefined && sensor.noiseLevel > Number(query.maxNoise)) return false;
  if (query.search) {
    const needle = query.search.trim().toLowerCase();
    if (!sensor.name.toLowerCase().includes(needle) &&
        !sensor.location.toLowerCase().includes(needle)) return false;
  }
  return true;
}

function filtered(query) {
  const result = sensors.filter(sensor => matches(sensor, query));
  const field = ['name', 'location', 'batteryLevel', 'noiseLevel', 'createdAt'].includes(query.sort)
    ? query.sort : 'createdAt';
  const direction = query.order === 'asc' ? 1 : -1;
  return result.sort((a, b) => {
    const left = a[field] ?? '';
    const right = b[field] ?? '';
    if (left === right) return a._id.localeCompare(b._id);
    return (left > right ? 1 : -1) * direction;
  });
}

router.get('/statistics/summary', (req, res) => {
  const total = sensors.length;
  const average = field => total
    ? sensors.reduce((sum, sensor) => sum + sensor[field], 0) / total : null;
  res.json({
    total,
    active: sensors.filter(sensor => sensor.status === 'active').length,
    inactive: sensors.filter(sensor => sensor.status === 'inactive').length,
    lowBattery: sensors.filter(sensor => sensor.batteryLevel < 20).length,
    avgBattery: average('batteryLevel'),
    avgNoise: average('noiseLevel'),
    maxNoise: total ? Math.max(...sensors.map(sensor => sensor.noiseLevel)) : null
  });
});
router.get('/statistics/by-location', (req, res) => {
  const groups = new Map();
  sensors.forEach(sensor => {
    const items = groups.get(sensor.location) || [];
    items.push(sensor);
    groups.set(sensor.location, items);
  });
  res.json([...groups].map(([location, items]) => ({
    location, total: items.length,
    avgBattery: items.reduce((sum, item) => sum + item.batteryLevel, 0) / items.length,
    avgNoise: items.reduce((sum, item) => sum + item.noiseLevel, 0) / items.length
  })).sort((a, b) => a.location.localeCompare(b.location, 'uk')));
});
router.get('/statistics/by-status', (req, res) => {
  res.json(['active', 'inactive', 'maintenance'].map(status => ({
    status, total: sensors.filter(sensor => sensor.status === status).length
  })).filter(item => item.total));
});
router.get('/statistics/low-battery', (req, res) => {
  res.json(sensors.filter(sensor => sensor.batteryLevel < 20)
    .sort((a, b) => a.batteryLevel - b.batteryLevel)
    .map(sensor => ({ name: sensor.name, location: sensor.location,
      batteryLevel: sensor.batteryLevel, isCritical: true })));
});
router.get('/statistics/top-noise', (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 5) || 5));
  res.json([...sensors].sort((a, b) => b.noiseLevel - a.noiseLevel).slice(0, limit)
    .map(sensor => ({ name: sensor.name, location: sensor.location, noiseLevel: sensor.noiseLevel })));
});
router.get('/search', (req, res) => {
  const { page, limit } = paginateQuery(req.query);
  const data = filtered(req.query);
  const total = data.length;
  const skip = (page - 1) * limit;
  res.json({ data: data.slice(skip, skip + limit), pagination: {
    page, limit, total, totalPages: Math.ceil(total / limit)
  } });
});
router.get('/', (req, res) => {
  const { page, limit } = paginateQuery(req.query);
  if (req.query.page !== undefined || req.query.limit !== undefined) {
    const data = filtered(req.query);
    const total = data.length;
    const skip = (page - 1) * limit;
    return res.json({ data: data.slice(skip, skip + limit), pagination: {
      page, limit, total, totalPages: Math.ceil(total / limit)
    } });
  }
  res.json(filtered(req.query).slice(0, 100));
});
router.get('/:id', (req, res) => {
  const sensor = sensors.find(item => item._id === req.params.id);
  if (!sensor) return res.status(404).json({ error: 'Not found' });
  res.json(sensor);
});
router.post('/', (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || !body.name || !body.location ||
      !Number.isFinite(body.batteryLevel) || !Number.isFinite(body.noiseLevel)) {
    return res.status(400).json({ error: 'Некоректні дані датчика' });
  }
  if (body.batteryLevel < 0 || body.batteryLevel > 100 || body.noiseLevel < 0 || body.noiseLevel > 140) {
    return res.status(400).json({ error: 'Некоректні дані датчика' });
  }
  const now = new Date().toISOString();
  const id = cryptoRandomId();
  const sensor = {
    _id: id, id, name: body.name.trim(), location: body.location.trim(),
    district: (body.district || '').trim(), status: body.status || 'active',
    batteryLevel: body.batteryLevel, noiseLevel: body.noiseLevel,
    isOnline: body.isOnline ?? true, createdAt: now, updatedAt: now
  };
  sensors.push(sensor);
  res.status(201).json(sensor);
});
router.patch('/:id', (req, res) => {
  const index = sensors.findIndex(item => item._id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Not found' });
  const allowed = ['name', 'location', 'district', 'status', 'batteryLevel', 'noiseLevel', 'isOnline'];
  const body = req.body || {};
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) return res.status(400).json({ error: 'Invalid field: ' + key });
  }
  sensors[index] = { ...sensors[index], ...body, updatedAt: new Date().toISOString() };
  res.json(sensors[index]);
});
router.put('/:id', (req, res) => {
  const index = sensors.findIndex(item => item._id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Not found' });
  const allowed = ['name', 'location', 'district', 'status', 'batteryLevel', 'noiseLevel', 'isOnline'];
  const body = req.body || {};
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) return res.status(400).json({ error: 'Invalid field: ' + key });
  }
  sensors[index] = { ...sensors[index], ...body, updatedAt: new Date().toISOString() };
  res.json(sensors[index]);
});
router.delete('/:id', (req, res) => {
  const index = sensors.findIndex(item => item._id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Not found' });
  sensors.splice(index, 1);
  res.status(204).end();
});

function cryptoRandomId() {
  const bytes = Array.from({ length: 12 }, () => Math.floor(Math.random() * 256));
  return bytes.map(byte => byte.toString(16).padStart(2, '0')).join('');
}

module.exports = router;
