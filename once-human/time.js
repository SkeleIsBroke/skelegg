// Cloudflare Pages Function  ->  https://your-site.pages.dev/api/time
// Returns the server's current time in milliseconds so every visitor
// uses the same clock, no matter what their own device clock says.

export function onRequest() {
  return new Response(JSON.stringify({ now: Date.now() }), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*"
    }
  });
}
