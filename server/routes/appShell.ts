import fs from "node:fs";
import path from "node:path";
import type { Request, RequestHandler } from "express";
import { resolveRequestHotelTenant } from "./hotelTenant.js";

export const defaultDocumentTitle = "Luxury Hotel - Special Guest Experience";

const titleCacheMs = 5 * 60_000;
const failedTitleCacheMs = 60_000;
const titleByHostname = new Map<string, { title: string; expiresAt: number }>();
let cachedTemplate: string | undefined;

const escapeHtml = (value: string) => value
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");

export const withDocumentTitle = (html: string, title: string) =>
  html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(title)}</title>`);

const readTemplate = () => {
  cachedTemplate ??= fs.readFileSync(path.resolve(process.cwd(), "dist/spa/index.html"), "utf8");
  return cachedTemplate;
};

const tenantDocumentTitle = async (request: Request) => {
  const hostname = request.hostname;
  const cached = titleByHostname.get(hostname);
  if (cached && cached.expiresAt > Date.now()) return cached.title;

  try {
    const tenant = await resolveRequestHotelTenant(request);
    const title = `${tenant.name} Special - Special Guest Experience`;
    titleByHostname.set(hostname, { title, expiresAt: Date.now() + titleCacheMs });
    return title;
  } catch {
    titleByHostname.set(hostname, { title: defaultDocumentTitle, expiresAt: Date.now() + failedTitleCacheMs });
    return defaultDocumentTitle;
  }
};

export const serveAppShell: RequestHandler = async (request, response, next) => {
  try {
    const title = await tenantDocumentTitle(request);
    response.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
    response.type("html").send(withDocumentTitle(readTemplate(), title));
  } catch (error) {
    next(error);
  }
};
