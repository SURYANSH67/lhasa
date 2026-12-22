/*
 * Experimental FloorPlanNet lite browser inference.
 * Model and vectorizer attribution: public/models/FLOORPLANNET-LICENSE.txt.
 * The model was trained on synthetic plans; its outputs are draft geometry.
 */
import { vectorize } from "./vectorize";
import { enhanceScan } from "./contrast";
import type { Geometry } from "./types";

const MODEL_URL = "/models/floorplannet-lite.onnx";
const MODEL_MAX_SIDE = 512;
const MAX_PIXELS = 40_000_000;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

type Progress = (message: string) => void;
export type InferenceResult = {
  project?: {id:string; token:string};
  key?: string;
  geometry: Geometry;
  previewUrl: string;
  meanConfidence: number;
  processingMs: number;
  notes: string[];
};

let sessionPromise: Promise<import("onnxruntime-web").InferenceSession> | null = null;

async function loadRuntime(): Promise<typeof import("onnxruntime-web/wasm")> {
  // Keep the ESM runtime as a static public asset. Next's production minifier
  // currently parses ONNX Runtime's import.meta worker code as a classic script.
  const load = new Function("url", "return import(url)") as (url: string) => Promise<typeof import("onnxruntime-web/wasm")>;
  return load("/models/onnxruntime/ort.wasm.min.mjs");
}

async function getSession(progress: Progress) {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      progress("Loading the experimental floor-plan model…");
      const ort = await loadRuntime();
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = "/models/onnxruntime/";
      const response = await fetch(MODEL_URL, { cache: "force-cache" });
      if (!response.ok) throw new Error("The floor-plan model could not be loaded. Please try again later.");
      progress("Preparing the model in your browser…");
      return ort.InferenceSession.create(await response.arrayBuffer(), {
        executionProviders: ["wasm"],
        graphOptimizationLevel: "all",
      });
    })();
    sessionPromise.catch(() => { sessionPromise = null; });
  }
  return sessionPromise;
}

export async function rasterizePlan(file: File): Promise<{ image: HTMLImageElement; previewUrl: string }> {
  let previewUrl: string;
  if (file.type === "application/pdf") {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    if (pdf.numPages < 1) throw new Error("This PDF does not contain a page to recognize.");
    const page = await pdf.getPage(1);
    const natural = page.getViewport({ scale: 1 });
    const scale = Math.min(3, 2400 / Math.max(natural.width, natural.height));
    const viewport = page.getViewport({ scale: Math.max(1, scale) });
    if (viewport.width * viewport.height > MAX_PIXELS) throw new Error("This PDF page is too large to process. Upload a lower-resolution plan.");
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser could not prepare the PDF page.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: context, viewport }).promise;
    previewUrl = canvas.toDataURL("image/png");
  } else {
    previewUrl = URL.createObjectURL(file);
  }

  const image = new Image();
  image.decoding = "async";
  image.src = previewUrl;
  await image.decode().catch(() => { throw new Error("This plan image could not be opened. Try another JPG, PNG or WebP."); });
  if (image.naturalWidth * image.naturalHeight > MAX_PIXELS) {
    if (file.type !== "application/pdf") URL.revokeObjectURL(previewUrl);
    throw new Error("This plan image is too large to process. Choose an image under 40 megapixels.");
  }
  return { image, previewUrl };
}

export async function recognizeFloorPlan(file: File, onProgress: Progress = () => undefined): Promise<InferenceResult> {
  const { image, previewUrl } = await rasterizePlan(file);
  try {
    const session = await getSession(onProgress);
    const scale = MODEL_MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight);
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const tensorWidth = Math.ceil(width / 32) * 32;
    const tensorHeight = Math.ceil(height / 32) * 32;
    const canvas = document.createElement("canvas");
    canvas.width = tensorWidth;
    canvas.height = tensorHeight;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("This browser could not prepare the plan image.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, tensorWidth, tensorHeight);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, tensorWidth, tensorHeight).data;
    enhanceScan(pixels, width, height, tensorWidth);
    const plane = tensorWidth * tensorHeight;
    const inputData = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
      inputData[i] = (pixels[i * 4] / 255 - MEAN[0]) / STD[0];
      inputData[plane + i] = (pixels[i * 4 + 1] / 255 - MEAN[1]) / STD[1];
      inputData[2 * plane + i] = (pixels[i * 4 + 2] / 255 - MEAN[2]) / STD[2];
    }
    onProgress("Detecting walls, room regions, doors and windows on this device…");
    await new Promise((resolve) => window.setTimeout(resolve, 20));
    const started = performance.now();
    const ort = await loadRuntime();
    const input = new ort.Tensor("float32", inputData, [1, 3, tensorHeight, tensorWidth]);
    const outputs = await session.run({ [session.inputNames[0]]: input });
    const output = outputs[session.outputNames[0]];
    const logits = output.data as Float32Array;
    const classCount = logits.length / plane;
    if (!Number.isInteger(classCount) || classCount !== 5) throw new Error("The experimental model returned an unsupported output format.");
    const labels = new Uint8Array(width * height);
    let confidenceTotal = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = y * tensorWidth + x;
      let best = 0;
      let bestLogit = -Infinity;
      for (let k = 0; k < classCount; k++) {
        const value = logits[k * plane + i];
        if (value > bestLogit) { bestLogit = value; best = k; }
      }
      let denominator = 0;
      for (let k = 0; k < classCount; k++) denominator += Math.exp(logits[k * plane + i] - bestLogit);
      confidenceTotal += 1 / denominator;
      labels[y * width + x] = best;
    }
    const gray = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = (y * tensorWidth + x) * 4;
      gray[y * width + x] = Math.round(.299 * pixels[i] + .587 * pixels[i + 1] + .114 * pixels[i + 2]);
    }
    let geometry = vectorize(labels, width, height, {}, [image.naturalWidth, image.naturalHeight], gray);
    onProgress("Reading printed room names on this device…");
    try {
      geometry = await (await import('./labels')).recogniseLabels(image, geometry);
    } catch { /* Keep usable boundaries even if language data cannot load. */ }
    return {
      geometry,
      previewUrl,
      meanConfidence: confidenceTotal / (width * height),
      processingMs: performance.now() - started,
      notes: [
        "Experimental model trained on procedurally generated plans; real-world accuracy has not been validated.",
        "Check English label suggestions and measurements. Shared outlines may contain multiple uses.",
        "Walls, rooms, doors and windows are draft detections. Check every boundary before using the layout.",
      ],
    };
  } catch (error) {
    if (file.type !== "application/pdf") URL.revokeObjectURL(previewUrl);
    throw error;
  }
}
