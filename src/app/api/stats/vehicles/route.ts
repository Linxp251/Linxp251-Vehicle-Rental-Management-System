import { NextRequest, NextResponse } from "next/server";
import { rentalManager } from "@/storage/database";

export async function GET(request: NextRequest) {
  try {
    const stats = await rentalManager.getVehicleRentalStatistics();

    return NextResponse.json({ success: true, data: stats });
  } catch (error) {
    console.error("Error fetching vehicle rental statistics:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch vehicle rental statistics" },
      { status: 500 }
    );
  }
}
