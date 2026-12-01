"use client";

import { useEffect } from "react";
import { captureEntryAttribution } from "@/lib/rd-station-client";
import { getVisitAttribution } from "@/lib/lead-attribution";

export function LeadAttributionCapture() {
  useEffect(() => { getVisitAttribution(); captureEntryAttribution(window.location.search, document.referrer); }, []);
  return null;
}
