import { NextRequest, NextResponse } from "next/server";
import { vehicleManager } from "@/storage/database";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status");
    const vehicleType = searchParams.get("vehicleType");
    const search = searchParams.get("search");
    const skip = parseInt(searchParams.get("skip") || "0");
    const limit = parseInt(searchParams.get("limit") || "100");

    const vehicles = await vehicleManager.getVehicles({
      skip,
      limit,
      filters: {
        status: status || undefined,
        vehicleType: vehicleType || undefined,
      },
      search: search || undefined,
    });

    return NextResponse.json({ success: true, data: vehicles });
  } catch (error) {
    console.error("Error fetching vehicles:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch vehicles" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const vehicle = await vehicleManager.createVehicle(body);
    return NextResponse.json({ success: true, data: vehicle }, { status: 201 });
  } catch (error) {
    console.error("Error creating vehicle:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create vehicle", details: (error as Error).message },
      { status: 500 }
    );
  }
}
