import client from "./client";
import { spotToWire, spotFromWire } from "../services/api/adapters";

export async function getSpots() {
  const res = await client.get("/spots");
  const list = Array.isArray(res?.data) ? res.data : [];
  return list.map(spotFromWire).filter(Boolean);
}

export function createSpot(input) {
  return client.post("/spots", spotToWire({ ...input, id: input.id || "", userId: input.userId || "", createdAt: Date.now() }));
}
