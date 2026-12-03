const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export const uploadsReady = Boolean(CLOUD && PRESET);

// kind: "photo" (square crop) or "project" (wide screenshot)
export async function uploadImage(file, kind = "project") {
  if (!uploadsReady) throw new Error("Image uploads are not set up yet");
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file");
  if (file.size > 5 * 1024 * 1024) throw new Error("Image must be 5 MB or smaller");

  const data = new FormData();
  data.append("file", file);
  data.append("upload_preset", PRESET);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, {
    method: "POST",
    body: data,
  });
  const json = await res.json();
  if (!res.ok || !json.secure_url) {
    throw new Error(json.error?.message || "Upload failed");
  }

  // Ask Cloudinary for a smaller, optimized version
  const size =
    kind === "photo"
      ? "c_fill,g_auto,w_500,h_500,f_auto,q_auto"
      : "c_limit,w_1200,f_auto,q_auto";
  return json.secure_url.replace("/upload/", `/upload/${size}/`);
}