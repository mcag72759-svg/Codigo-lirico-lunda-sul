"use client";

import { useSyncExternalStore } from "react";

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener("clls-data-saver", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("clls-data-saver", callback);
  };
}

function getSnapshot(): boolean {
  return window.localStorage.getItem("clls-data-saver") === "1";
}

function getServerSnapshot(): boolean {
  return false;
}

export function useDataSaver(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
