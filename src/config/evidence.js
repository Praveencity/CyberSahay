export const maxEvidenceBytes = 10 * 1024 * 1024;
export const maxEvidenceFiles = 5;
export const evidenceAccept = ".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm";

export function clipboardImage(data) {
  if (!data) {
    return null;
  }

  const files = Array.from(data.files || []);
  if (files.length === 0) {
    for (const item of Array.from(data.items || [])) {
      if (item.kind !== "file") {
        continue;
      }
      const file = item.getAsFile();
      if (file) {
        files.push(file);
      }
    }
  }

  if (files.length === 0) {
    return null;
  }
  if (files.length > 1) {
    return { error: "onePaste" };
  }

  const [file] = files;
  // Some browsers paste an image with a filename but no MIME type.
  const supportedType = ["image/png", "image/jpeg", "image/webp"].includes(file.type);
  const supportedFilename = !file.type && /\.(png|jpe?g|webp)$/i.test(file.name);

  if (!supportedType && !supportedFilename) {
    return { error: "pasteFormats" };
  }
  if (!file.size) {
    return { error: "Select an image or video." };
  }
  if (file.size > maxEvidenceBytes) {
    return { error: "Each file must be 10 MB or smaller." };
  }

  return { file };
}

// Keep only the file name (no folder path) and limit its length.
export function evidenceFilename(original) {
  const base = original.split(/[\\/]/).pop() || "";
  const cleaned = [...base]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join("")
    .trim()
    .slice(0, 180);

  return cleaned || "evidence";
}
