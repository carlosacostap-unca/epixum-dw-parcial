import PocketBase from "pocketbase";

export function getServerPocketBaseUrl() {
  const url = process.env.POCKETBASE_URL?.trim();

  if (!url) {
    throw new Error("Missing POCKETBASE_URL. Define it in .env.local for server-side PocketBase access.");
  }

  return url.replace(/\/$/, "");
}

export function getServerPocketBase() {
  const pb = new PocketBase(getServerPocketBaseUrl());
  pb.autoCancellation(false);
  return pb;
}

export function getPocketBaseEnvironmentStatus() {
  return {
    publicUrl: Boolean(process.env.NEXT_PUBLIC_POCKETBASE_URL?.trim()),
    serverUrl: Boolean(process.env.POCKETBASE_URL?.trim()),
    adminEmail: Boolean(process.env.POCKETBASE_ADMIN_EMAIL?.trim()),
    adminPassword: Boolean(process.env.POCKETBASE_ADMIN_PASSWORD?.trim()),
  };
}
