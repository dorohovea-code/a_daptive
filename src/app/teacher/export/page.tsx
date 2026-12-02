"use client";

import { ResponseLogExport } from "@/components/ResponseLogExport";

export default function TeacherExportPage() {
  return (
    <ResponseLogExport
      title="Export response log"
      lead="Download attempt responses for analysis in R, Python, or a spreadsheet. Scoped to your teaching groups."
    />
  );
}
