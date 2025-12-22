import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const BGG_API_BASE = 'https://boardgamegeek.com/xmlapi2';
const BGG_API_TOKEN = Deno.env.get('BGG_API_TOKEN');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { endpoint, params } = await req.json();
    
    if (!endpoint) {
      return new Response(
        JSON.stringify({ error: 'Missing endpoint parameter' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build URL with params
    const url = new URL(`${BGG_API_BASE}/${endpoint}`);
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value));
        }
      });
    }

    console.log(`BGG API request: ${url.toString()}`);

    // Make request to BGG with authorization
    const response = await fetch(url.toString(), {
      headers: {
        'Authorization': `Bearer ${BGG_API_TOKEN}`,
        'Accept': 'application/xml',
      },
    });

    if (!response.ok) {
      console.error(`BGG API error: ${response.status} ${response.statusText}`);
      return new Response(
        JSON.stringify({ error: `BGG API returned ${response.status}` }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const xmlText = await response.text();
    
    return new Response(
      JSON.stringify({ xml: xmlText }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in bgg-proxy function:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
