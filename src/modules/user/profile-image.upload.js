import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink } from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import { HttpError } from "../../http-error.js";

export const profileUploadDirectory = path.resolve(
    process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads", "profile")
);

async function ensureUploadDirectory() {
    await mkdir(profileUploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
    destination(req, file, callback) {
        ensureUploadDirectory().then(() => callback(null, profileUploadDirectory), callback);
    },
    filename(req, file, callback) {
        callback(null, randomUUID());
    }
});

function fileFilter(req, file, callback) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
        return callback(new HttpError(400, "Only JPEG, PNG, and WebP images are accepted"));
    }
    return callback(null, true);
}

function buildUploader(maxFileSize) {
    return multer({
        storage,
        fileFilter,
        limits: { fileSize: maxFileSize, files: 1, fields: 0, parts: 1 }
    }).single("image");
}

export const uploadAvatarImage = buildUploader(2 * 1024 * 1024);
export const uploadCoverImage = buildUploader(5 * 1024 * 1024);

export async function detectImageExtension(filePath) {
    const handle = await readFile(filePath);
    if (handle.length >= 3 && handle[0] === 0xff && handle[1] === 0xd8 && handle[2] === 0xff) {
        return ".jpg";
    }
    if (handle.length >= 8 && handle.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
        return ".png";
    }
    if (handle.length >= 12 && handle.toString("ascii", 0, 4) === "RIFF" && handle.toString("ascii", 8, 12) === "WEBP") {
        return ".webp";
    }
    throw new HttpError(400, "Uploaded file is not a supported JPEG, PNG, or WebP image");
}

export async function finalizeUploadedImage(file) {
    if (!file) throw new HttpError(400, "An image file is required in the image field");
    try {
        const extension = await detectImageExtension(file.path);
        const filename = `${file.filename}${extension}`;
        const finalPath = path.join(profileUploadDirectory, filename);
        await rename(file.path, finalPath);
        return { filename, path: finalPath };
    } catch (error) {
        await removeUploadedFile(file.path);
        throw error;
    }
}

export async function removeUploadedFile(filePath) {
    if (!filePath) return;
    try {
        await unlink(filePath);
    } catch (error) {
        if (error.code !== "ENOENT") throw error;
    }
}

export function isSafeGeneratedFilename(filename) {
    return typeof filename === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/i.test(filename);
}
