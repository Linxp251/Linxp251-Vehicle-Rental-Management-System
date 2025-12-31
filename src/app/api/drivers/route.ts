import { NextRequest, NextResponse } from "next/server";
import { driverManager } from "@/storage/database";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const name = searchParams.get("name");
    const idCard = searchParams.get("idCard");
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const skip = parseInt(searchParams.get("skip") || "0");
    const limit = parseInt(searchParams.get("limit") || "100");

    const drivers = await driverManager.getDrivers({
      skip,
      limit,
      filters: {
        name: name || undefined,
        idCard: idCard || undefined,
        status: status || undefined,
      },
      search: search || undefined,
    });

    return NextResponse.json({ success: true, data: drivers });
  } catch (error) {
    console.error("Error fetching drivers:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch drivers" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const driver = await driverManager.createDriver(body);
    return NextResponse.json({ success: true, data: driver }, { status: 201 });
  } catch (error) {
    console.error("Error creating driver:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create driver" },
      { status: 500 }
    );
  }
}
