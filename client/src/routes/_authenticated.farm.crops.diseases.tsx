import { createFileRoute } from "@tanstack/react-router";
import { CropScanner } from "./_authenticated.intelligence.scan";

export const Route = createFileRoute("/_authenticated/farm/crops/diseases")({
  head: () => ({ meta: [{ title: "Diseases & Treatment · Crops" }] }),
  component: () => (
    <CropScanner
      title="Diseases & Treatment"
      subtitle="Scan crop or disease — capture a photo or upload an image for instant AI-powered identification and treatment advice."
    />
  ),
});
