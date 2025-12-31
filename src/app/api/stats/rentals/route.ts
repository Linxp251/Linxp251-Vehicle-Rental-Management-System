import { NextRequest, NextResponse } from "next/server";
import { rentalManager } from "@/storage/database";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get("startDate") || new Date().toISOString().split('T')[0];
    const endDate = searchParams.get("endDate") || new Date().toISOString().split('T')[0];

    const stats = await rentalManager.getRentStatistics(
      new Date(startDate),
      new Date(endDate)
    );

    return NextResponse.json({ success: true, data: stats });
  } catch (error) {
    console.error("Error fetching rent statistics:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch rent statistics" },
      { status: 500 }
    );
  }
}
