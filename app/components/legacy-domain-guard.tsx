"use client";

import { useEffect } from "react";
import { installLegacyDomainGuard } from "../lib/legacy-domain-guard";

export default function LegacyDomainGuard() {
  useEffect(() => installLegacyDomainGuard(document), []);
  return null;
}
