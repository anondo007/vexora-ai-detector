const MODEL_URL =
  "https://huggingface.co/TensorFold/detectra-v1/resolve/main/model.onnx";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range, Content-Type",
  "Access-Control-Expose-Headers":
    "Content-Length, Content-Range, Accept-Ranges"
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/model") {
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: CORS_HEADERS
        });
      }

      if (!["GET", "HEAD"].includes(request.method)) {
        return new Response("Method not allowed", {
          status: 405,
          headers: CORS_HEADERS
        });
      }

      try {
        const headers = new Headers();

        const range = request.headers.get("Range");
        if (range) headers.set("Range", range);

        const upstream = await fetch(MODEL_URL, {
          method: request.method,
          headers,
          redirect: "follow"
        });

        const responseHeaders = new Headers(CORS_HEADERS);

        for (const name of [
          "Content-Type",
          "Content-Length",
          "Content-Range",
          "Accept-Ranges",
          "ETag",
          "Last-Modified"
        ]) {
          const value = upstream.headers.get(name);
          if (value) responseHeaders.set(name, value);
        }

        responseHeaders.set(
          "Cache-Control",
          "public, max-age=86400"
        );

        if (!upstream.ok) {
          return new Response(
            "Model host error: " + upstream.status,
            {
              status: upstream.status,
              headers: responseHeaders
            }
          );
        }

        return new Response(
          request.method === "HEAD" ? null : upstream.body,
          {
            status: upstream.status,
            headers: responseHeaders
          }
        );

      } catch (error) {
        return new Response(
          "Model proxy failed: " + error.message,
          {
            status: 502,
            headers: CORS_HEADERS
          }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
