// Supabase Edge Function: tmdb-proxy
// Set secret: TMDB_API_KEY. Deploy with: supabase functions deploy tmdb-proxy
// This starter proxies safe TMDB GET requests without exposing the key in the browser.
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const allowed = new Set(["trending/movie/week", "movie/popular", "movie/top_rated", "movie/upcoming", "genre/movie/list"]);
serve(async (req) => {
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
  };
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405, headers: cors });
  const url = new URL(req.url);
  const path = url.searchParams.get("path") ?? "trending/movie/week";
  if (!allowed.has(path)) return new Response(JSON.stringify({ error: "Path not allowed" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  const key = Deno.env.get("TMDB_API_KEY");
  if (!key) return new Response(JSON.stringify({ error: "TMDB_API_KEY is not configured" }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  const upstream = await fetch(`https://api.themoviedb.org/3/${path}`, { headers: { Authorization: `Bearer ${key}`, accept: "application/json" } });
  const body = await upstream.text();
  return new Response(body, { status: upstream.status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "public, max-age=300" } });
});
