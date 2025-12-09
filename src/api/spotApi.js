import client from "./client";

export function getSpots() {
  return client.get("/spots");
}

export function createSpot(payload) {
  return client.post("/spots", payload);
}