// Load a File into a decoded HTMLImageElement (object URL).
export async function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();
  return img;
}

// Downscale + encode an image to a JPEG data URL for sending to a cloud API.
export function imageToDataURL(img: HTMLImageElement, max = 1024, quality = 0.9): string {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}
