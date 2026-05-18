"use client";

import PocketBase from "pocketbase";

let browserClient: PocketBase | null = null;

export function getPublicPocketBaseUrl() {
  const url = process.env.NEXT_PUBLIC_POCKETBASE_URL?.trim();

  if (!url) {
    throw new Error(
      "Missing NEXT_PUBLIC_POCKETBASE_URL. Define it in .env.local to enable PocketBase authentication.",
    );
  }

  return url.replace(/\/$/, "");
}

export function getBrowserPocketBase() {
  if (!browserClient) {
    browserClient = new PocketBase(getPublicPocketBaseUrl());
    browserClient.autoCancellation(false);
  }

  return browserClient;
}

export function isPublicPocketBaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_POCKETBASE_URL?.trim());
}
