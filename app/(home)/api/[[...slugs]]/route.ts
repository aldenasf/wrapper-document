import server from "../../_backend/server";

/**
 * Adaptor Nextjs to Elysia
 */
export const GET = server.fetch;
export const POST = server.fetch;
export const PUT = server.fetch;
export const PATCH = server.fetch;
export const DELETE = server.fetch;
export const OPTIONS = server.fetch;
