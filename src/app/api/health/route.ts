import { NextResponse } from "next/server";

import { sqlClient } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await sqlClient.unsafe("select 1");
    return NextResponse.json({
      status: "ok",
      database: "up",
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        database: "down",
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
