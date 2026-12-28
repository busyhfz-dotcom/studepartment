import { NextResponse, type NextRequest } from "next/server";
import { opportunityKeywords } from "@/server/opportunities/intelligence";
import { parseOpportunityQuery } from "@/server/opportunities/query";
import { consumeClientRateLimit, RateLimitExceededError, rateLimitErrorResponse } from "@/server/security/rate-limit";

export async function GET(request: NextRequest) {
  try {
    await consumeClientRateLimit(request, "opportunities:keywords", { windowSeconds: 60, max: 30 });
    const data = await opportunityKeywords(parseOpportunityQuery(request.nextUrl.searchParams));
    return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof RateLimitExceededError) return rateLimitErrorResponse(error);
    console.error("Opportunity keywords unavailable", error);
    return new NextResponse(null, { status: 503 });
  }
}
