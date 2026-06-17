import { supabase } from "./supabase";
import { imageToDataURL } from "./image";
import type { FullReport } from "../types";
import type { Answers } from "../components/Onboarding";

// Convert a data URL to a Blob for upload.
function dataURLtoBlob(dataURL: string): Blob {
  const [head, b64] = dataURL.split(",");
  const mime = head.match(/:(.*?);/)?.[1] ?? "image/jpeg";
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

// Upload the front photo to the user's private folder; returns the storage path.
export async function uploadPhoto(userId: string, img: HTMLImageElement, ts: number): Promise<string | null> {
  if (!supabase) return null;
  const path = `${userId}/${ts}.jpg`;
  const blob = dataURLtoBlob(imageToDataURL(img, 1024, 0.85));
  const { error } = await supabase.storage.from("faces").upload(path, blob, { upsert: true, contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}

// Save one analysis. ts is passed in (the app stamps it) so the call stays pure.
export async function saveReport(
  userId: string,
  answers: Answers | null,
  report: FullReport,
  img: HTMLImageElement,
  ts: number
): Promise<void> {
  if (!supabase) throw new Error("Supabase not configured");
  let photo_path: string | null = null;
  try { photo_path = await uploadPhoto(userId, img, ts); } catch { /* photo optional */ }
  const { error } = await supabase.from("reports").insert({
    user_id: userId,
    answers,
    overall: report.overall,
    report,
    photo_path,
  });
  if (error) throw error;
}

export interface ReportRow { id: string; created_at: string; overall: number | null; answers: Answers | null; }

export async function listReports(userId: string): Promise<ReportRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("reports")
    .select("id, created_at, overall, answers")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as ReportRow[];
}
