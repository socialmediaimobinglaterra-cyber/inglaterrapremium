import { put } from "@vercel/blob";
import { requireProductionEffect } from "./runtime-policy";

// Called only after the admin action authenticates the editor.
export const putProductionBlob: typeof put = async (...args) => {
  requireProductionEffect();
  return put(...args);
};
