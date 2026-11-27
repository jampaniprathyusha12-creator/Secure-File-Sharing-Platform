
const db = require("./database");
const fs = require("fs");
const path = require("path");

const uploadDir = path.join(__dirname, "../uploads");

function cleanupExpiredFiles() {
    try {
        const expiredLinks = db.prepare(`
            SELECT
                download_links.id,
                download_links.file_id,
                files.stored_name
            FROM download_links
            JOIN files ON files.id = download_links.file_id
            WHERE download_links.expires_at <= ?
        `).all(new Date().toISOString());

        const removeExpired = db.transaction(() => {
            for (const link of expiredLinks) {
                const filePath = path.join(uploadDir, link.stored_name);

                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }

                db.prepare(`
                    DELETE FROM download_links
                    WHERE id = ?
                `).run(link.id);

                // Remove the file record only if no other links reference it
                db.prepare(`
                    DELETE FROM files
                    WHERE id = ?
                    AND NOT EXISTS (
                        SELECT 1 FROM download_links
                        WHERE file_id = ?
                    )
                `).run(link.file_id, link.file_id);
            }
        });

        removeExpired();

        if (expiredLinks.length > 0) {
            console.log(
                `Cleanup completed: ${expiredLinks.length} expired link(s) removed.`
            );
        }

    } catch (error) {
        console.error("Cleanup error:", error.message);
    }
}

module.exports = cleanupExpiredFiles;
