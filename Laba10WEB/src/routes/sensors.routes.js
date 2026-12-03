import { Router } from "express";
import sensors from "../data/sensors.js";

const router = Router();
let nextId = Math.max(0, ...sensors.map((sensor) => sensor.id)) + 1;

function validSensor(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return false;
  }

  return typeof data.name === "string"
    && data.name.trim() !== ""
    && typeof data.district === "string"
    && data.district.trim() !== ""
    && typeof data.noiseLevel === "number"
    && Number.isFinite(data.noiseLevel)
    && data.noiseLevel >= 0
    && data.noiseLevel <= 120
    && (data.status === "active" || data.status === "inactive");
}

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

router.get("/stats", (req, res) => {
  const active = sensors.filter((sensor) => sensor.status === "active").length;
  const inactive = sensors.filter((sensor) => sensor.status === "inactive").length;
  const noiseTotal = sensors.reduce(
    (sum, sensor) => sum + sensor.noiseLevel,
    0
  );

  res.json({
    total: sensors.length,
    active,
    inactive,
    averageNoiseLevel: sensors.length === 0 ? 0 : noiseTotal / sensors.length
  });
});

router.get("/", (req, res) => {
  let result = sensors;
  const { status, district } = req.query;

  if (status !== undefined) {
    result = result.filter((sensor) => sensor.status === status);
  }

  if (district !== undefined) {
    result = result.filter((sensor) => sensor.district === district);
  }

  res.json(result);
});

router.get("/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "Invalid sensor ID" });
  }

  const sensor = sensors.find((item) => item.id === id);
  if (!sensor) {
    return res.status(404).json({ message: "Sensor not found" });
  }

  res.json(sensor);
});

router.post("/", (req, res) => {
  if (!validSensor(req.body)) {
    return res.status(400).json({ message: "Invalid sensor data" });
  }

  const { name, district, noiseLevel, status } = req.body;
  const sensor = {
    id: nextId++,
    name: name.trim(),
    district: district.trim(),
    noiseLevel,
    status
  };

  sensors.push(sensor);
  res.status(201).json(sensor);
});

router.put("/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "Invalid sensor ID" });
  }

  const sensor = sensors.find((item) => item.id === id);
  if (!sensor) {
    return res.status(404).json({ message: "Sensor not found" });
  }

  if (!validSensor(req.body)) {
    return res.status(400).json({ message: "Invalid sensor data" });
  }

  const { name, district, noiseLevel, status } = req.body;
  sensor.name = name.trim();
  sensor.district = district.trim();
  sensor.noiseLevel = noiseLevel;
  sensor.status = status;

  res.json(sensor);
});

router.delete("/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "Invalid sensor ID" });
  }

  const index = sensors.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ message: "Sensor not found" });
  }

  sensors.splice(index, 1);
  res.status(204).send();
});

export default router;
