import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

const allowedExact = new Set([
  "trending/movie/week",
  "movie/popular",
  "movie/top_rated",
  "movie/upcoming",
  "genre/movie/list",
]);

function allowedPath(path: string) {
  return allowedExact.has(path)
    || /^search/movie$/.test(path)
    || /^discover/movie$/.test(path)
    || /^movie/[0-9]+$/.test(path)
    || /^movie/[0-9]+/videos$/.test(path);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const incoming = new URL(req.url);
  const path = incoming.searchParams.get("path") ?? "trending/movie/week";
  if (!allowedPath(path)) {
    return new Response(JSON.stringify({ error: "TMDB endpoint not allowed" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const apiKey = Deno.env.get("TMDB_API_KEY");
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "TMDB_API_KEY secret is missing in Supabase" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const upstreamUrl = new URL("https://api.themoviedb.org/3/" + path);
  for (const [key, value] of incoming.searchParams.entries()) {
    if (key !== "path" && ["query", "page", "with_genres", "language", "include_adult", "sort_by"].includes(key)) {
      upstreamUrl.searchParams.set(key, value);
    }
  }
  upstreamUrl.searchParams.set("api_key", apiKey);

  try {
    const upstream = await fetch(upstreamUrl.toString(), {
      headers: { accept: "application/json" },
    });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=180",
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Could not reach TMDB" }), {
      status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
