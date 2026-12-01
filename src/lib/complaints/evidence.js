import { db } from "../db";
import { commit, getComplaint, safeAnswer } from "./operations";
import { nextField } from "./workflow";
import { maxEvidenceBytes, maxEvidenceFiles } from "../../config/evidence";

const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const mp4Brands = new Set(["isom", "iso2", "iso5", "iso6", "mp41", "mp42", "avc1", "M4V ", "MSNV", "dash"]);

export const evidenceMetadata = {
  id: true,
  name: true,
  mediaType: true,
  size: true,
  note: true,
};

export const evidenceOrder = [{ createdAt: "asc" }, { id: "asc" }];

// Check the first few bytes of the uploaded file to detect its real image or video format.
export function evidenceMediaType(bytes) {
  if (bytes.length < 12) {
    return null;
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (bytes.subarray(0, 8).equals(pngHeader)) {
    return "image/png";
  }
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") {
    return "image/webp";
  }

  if (bytes.toString("latin1", 4, 8) === "ftyp") {
    const brand = bytes.toString("latin1", 8, 12);
    if (brand === "qt  ") {
      return "video/quicktime";
    }
    if (mp4Brands.has(brand)) {
      return "video/mp4";
    }
  }

  const isWebmHeader = bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  if (isWebmHeader && bytes.subarray(4, 128).includes("webm")) {
    return "video/webm";
  }

  return null;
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

// Validate the file and prepare the fields saved with its bytes.
export async function uploadedEvidence(form) {
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) {
    return { error: "Select an image or video.", status: 400 };
  }
  if (file.size > maxEvidenceBytes) {
    return { error: "Each file must be 10 MB or smaller.", status: 413 };
  }
  const checkedNote = safeAnswer(form.get("note") ?? "");
  if (checkedNote.error) {
    return checkedNote;
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const mediaType = evidenceMediaType(bytes);
  if (!mediaType) {
    return { error: "Use a JPG, PNG, WebP, MP4, MOV or WebM file.", status: 415 };
  }
  return {
    file: {
      name: evidenceFilename(file.name),
      mediaType,
      size: bytes.length,
      note: checkedNote.text,
      bytes,
    },
  };
}

export function listEvidence(complaintId, client = db) {
  return client.evidenceFile.findMany({
    where: { complaintId },
    select: evidenceMetadata,
    orderBy: evidenceOrder,
  });
}

export async function checkStorage(client, userId, bytes) {
  const { _sum } = await client.evidenceFile.aggregate({
    where: { complaint: { userId } },
    _sum: { size: true },
  });
  if ((_sum.size || 0) + bytes > 100 * 1024 * 1024) {
    return { error: "Evidence storage is full. Remove a file before uploading.", status: 413 };
  }
  return null;
}

export function reviseEvidenceDraft(client, complaint) {
  const status = nextField(complaint.category, complaint.answers) ? "IN_PROGRESS" : "DRAFT_READY";
  return commit(complaint, { status }, client);
}

export function hasMaxEvidence(files) {
  return files.length >= maxEvidenceFiles;
}

export async function complaintWithEvidence(userId, id, select) {
  const complaint = await getComplaint(userId, id, db, select);
  if (!complaint) {
    return null;
  }
  const files = await listEvidence(id, db);
  return { complaint, files };
}
