"use client";

import { ResponseLogExport } from "@/components/ResponseLogExport";

export default function MethodistExportPage() {
  return (
    <ResponseLogExport
      title="Export response log"
      lead="Download attempt responses (θ/b trail, correctness, ids) for psychometrics and research."
    />
  );
}