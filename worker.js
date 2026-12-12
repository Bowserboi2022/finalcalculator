// Serves index.md instead of index.html to clients that ask for Markdown, such as AI agents.
// Only "/" runs through here (see run_worker_first in wrangler.jsonc); Cloudflare serves the rest directly.

const wantsMarkdown = (accept) => /\btext\/markdown\b(?!\s*;\s*q=0(\.0*)?\s*(,|$))/i.test(accept ?? "");

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const markdown = url.pathname === "/" && wantsMarkdown(request.headers.get("Accept"));
    if (markdown) url.pathname = "/index.md";

    const asset = await env.ASSETS.fetch(new Request(url, request));
    const response = new Response(asset.body, asset);
    response.headers.append("Vary", "Accept"); // so caches keep the two versions apart
    if (markdown) response.headers.set("Content-Type", "text/markdown; charset=utf-8");
    return response;
  },
};
