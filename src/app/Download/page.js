import React from "react";
import DownloadForm from "./DownloadForm";
import { requireFeature } from "@/app/lib/auth";

export default async function Download() {
  // Access is defined in accounts/access_config.py, not here.
  await requireFeature("download");

  return <DownloadForm />;
}
