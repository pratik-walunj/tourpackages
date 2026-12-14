/**
 * Preview mode: the site runs without a database server, from a read-only copy of the sample content.
 * It is on whenever DATABASE_URL is missing in a production build. Nothing a visitor sends can be kept,
 * so every form must refuse clearly instead of pretending to save.
 */
export const PREVIEW = !process.env.DATABASE_URL && process.env.NODE_ENV === "production";
export const PREVIEW_MESSAGE = "This is a preview website, so we cannot take requests yet. Nothing was sent or saved.";
