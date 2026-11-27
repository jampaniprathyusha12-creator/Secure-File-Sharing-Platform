const { fromFile } = require("file-type");
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const db = require("../database/database");

const router = express.Router();

const uploadDir = path.join(__dirname, "../uploads");

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Allowed file types
const allowedTypes = {
    "application/pdf": [".pdf"],
    "image/jpeg": [".jpg", ".jpeg"],
    "image/png": [".png"],
    "text/plain": [".txt"],
    "application/zip": [".zip"]
};

// Configure storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {
        const safeName = crypto.randomBytes(16).toString("hex");
        cb(null, safeName);
    }
});

// Validate uploaded files
const upload = multer({
    storage,

    limits: {
        fileSize: 10 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const validExtensions = allowedTypes[file.mimetype];

        if (!validExtensions || !validExtensions.includes(extension)) {
            return cb(new Error("Unsupported file type."));
        }

        cb(null, true);
    }
});

// Upload file and generate secure link
router.post("/upload", (req, res) => {
    upload.single("file")(req, res, async (err) => {
        if (err) {
            return res.status(400).json({
                error: err.message
            });
        }

        if (!req.file) {
            return res.status(400).json({
                error: "Please select a file."
            });
        }


        try {
            const extension = path.extname(req.file.originalname).toLowerCase();

            // Verify the actual contents of the uploaded file
            if (extension === ".txt") {
                const sample = fs.readFileSync(req.file.path).subarray(0, 8192);

                try {
                    new TextDecoder("utf-8", { fatal: true }).decode(sample);

                    if (sample.includes(0)) {
                        throw new Error("Binary content detected");
                    }
                } catch {
                    fs.unlinkSync(req.file.path);

                    return res.status(400).json({
                        error: "The uploaded file is not a valid text file."
                    });
                }
            } else {
                const detectedType = await fromFile(req.file.path);

                if (
                    !detectedType ||
                    detectedType.mime !== req.file.mimetype ||
                    !allowedTypes[detectedType.mime]?.includes(extension)
                ) {
                    fs.unlinkSync(req.file.path);

                    return res.status(400).json({
                        error: "File content does not match its declared type."
                    });
                }
            }

            const expiresIn = Number(req.body.expiresIn);

            const maxDownloads = Number(req.body.maxDownloads);

            if (
                !Number.isInteger(expiresIn) ||
                expiresIn < 1 ||
                expiresIn > 10080 ||
                !Number.isInteger(maxDownloads) ||
                maxDownloads < 1 ||
                maxDownloads > 100
            ) {
                fs.unlinkSync(req.file.path);

                return res.status(400).json({
                    error: "Invalid expiration time or download limit."
                });
            }

            const token = crypto.randomBytes(32).toString("hex");
            const tokenHash = crypto
                .createHash("sha256")
                .update(token)
                .digest("hex");

            const expiresAt = new Date(
                Date.now() + expiresIn * 60 * 1000
            ).toISOString();

            const insertFile = db.prepare(`
                INSERT INTO files
                (original_name, stored_name, mime_type, file_size)
                VALUES (?, ?, ?, ?)
            `);

            const fileResult = insertFile.run(
                path.basename(req.file.originalname),
                req.file.filename,
                req.file.mimetype,
                req.file.size
            );

            const insertLink = db.prepare(`
                INSERT INTO download_links
                (file_id, token_hash, expires_at, max_downloads)
                VALUES (?, ?, ?, ?)
            `);

            insertLink.run(
                fileResult.lastInsertRowid,
                tokenHash,
                expiresAt,
                maxDownloads
            );

            res.status(201).json({
                message: "File uploaded successfully.",
                downloadLink: `${process.env.BASE_URL}/api/files/download/${token}`,
                expiresAt,
                maxDownloads
            });

        } catch (error) {
            if (fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }

            console.error(error);

            res.status(500).json({
                error: "Unable to process the uploaded file."
            });
        }
    });
});

// Download using secure token
router.get("/download/:token", (req, res) => {
    try {
        const token = req.params.token;

        if (!/^[a-f0-9]{64}$/.test(token)) {
            return res.status(404).json({
                error: "Invalid or unavailable download link."
            });
        }

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const downloadFile = db.transaction(() => {
            const link = db.prepare(`
                SELECT
                    download_links.*,
                    files.original_name,
                    files.stored_name,
                    files.mime_type
                FROM download_links
                JOIN files ON files.id = download_links.file_id
                WHERE token_hash = ?
            `).get(tokenHash);

            if (!link) {
                return { error: "Invalid or unavailable download link." };
            }

            if (Date.now() >= new Date(link.expires_at).getTime()) {
                return { error: "This download link has expired." };
            }

            if (link.download_count >= link.max_downloads) {
                return { error: "Download limit reached." };
            }

            const filePath = path.join(uploadDir, link.stored_name);

            if (!fs.existsSync(filePath)) {
                return { error: "File is no longer available." };
            }

            const result = db.prepare(`
                UPDATE download_links
                SET download_count = download_count + 1
                WHERE id = ? AND download_count < max_downloads
            `).run(link.id);

            if (result.changes !== 1) {
                return { error: "Download limit reached." };
            }

            return {
                filePath,
                originalName: link.original_name,
                mimeType: link.mime_type
            };
        });

        const result = downloadFile();

        if (result.error) {
            return res.status(403).json({
                error: result.error
            });
        }

        res.download(
            result.filePath,
            result.originalName,
            (err) => {
                if (err) {
                    console.error("Download error:", err.message);
                }
            }
        );

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: "Download failed."
        });
    }
});

module.exports = router;
