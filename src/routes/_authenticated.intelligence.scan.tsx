import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Camera, Upload, ScanLine, Leaf, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/intelligence/scan")({
  head: () => ({ meta: [{ title: "Scan a Crop / Disease" }] }),
  component: ScanPage,
});

function ScanPage() {
  return <CropScanner title="Scan a Crop / Disease" subtitle="Upload or capture a leaf photo — Agrax AI will identify the crop and any suspected disease." />;
}

export function CropScanner({ title, subtitle }: { title: string; subtitle: string }) {
  const [image, setImage] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<{ crop: string; disease: string; confidence: number; action: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const onFile = (f?: File) => {
    if (!f) return;
    const url = URL.createObjectURL(f);
    setImage(url);
    setResult(null);
    setScanning(true);
    setTimeout(() => {
      setResult({
        crop: "Tomato (Solanum lycopersicum)",
        disease: "Early Blight (Alternaria solani)",
        confidence: 92,
        action: "Remove affected foliage. Apply copper-based fungicide every 7 days. Improve airflow between plants.",
      });
      setScanning(false);
    }, 1600);
  };

  const reset = () => { setImage(null); setResult(null); setScanning(false); };

  return (
    <AppShell>
      <PageHeader title={title} subtitle={subtitle} />
      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3 p-4 sm:p-6">
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />

          {!image ? (
            <div className="grid place-items-center rounded-xl border-2 border-dashed border-border bg-muted/30 px-6 py-16 text-center">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary">
                <ScanLine className="h-8 w-8" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold">Scan Crop or Disease</h3>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Take a clear photo of a leaf or affected area, or upload an existing image.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button onClick={() => cameraRef.current?.click()} className="gap-2">
                  <Camera className="h-4 w-4" /> Take Photo
                </Button>
                <Button variant="outline" onClick={() => fileRef.current?.click()} className="gap-2">
                  <Upload className="h-4 w-4" /> Upload Image
                </Button>
              </div>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-xl">
              <img src={image} alt="Uploaded crop" className="w-full max-h-[420px] object-cover" />
              <Button size="icon" variant="secondary" className="absolute right-3 top-3" onClick={reset}>
                <X className="h-4 w-4" />
              </Button>
              {scanning && (
                <div className="absolute inset-0 grid place-items-center bg-background/70 backdrop-blur-sm">
                  <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
                    <p className="mt-3 text-sm font-medium">Analyzing image…</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-primary" />
            <h3 className="font-display text-base font-semibold">Scan Result</h3>
          </div>
          {!result ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Results will appear here after you scan or upload an image.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Crop</div>
                <div className="mt-0.5 font-medium">{result.crop}</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Detected condition</div>
                <div className="mt-0.5 flex items-center gap-2 font-medium">
                  {result.disease}
                  <Badge className="bg-warning/20 text-warning-foreground hover:bg-warning/20">{result.confidence}%</Badge>
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Recommended action</div>
                <p className="mt-1 text-sm">{result.action}</p>
              </div>
              <Button variant="outline" className="w-full" onClick={reset}>Scan another</Button>
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
