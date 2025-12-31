import { NextRequest, NextResponse } from "next/server";
import { rentalManager } from "@/storage/database";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const customerId = searchParams.get("customerId");
    const status = searchParams.get("status");
    const rentalType = searchParams.get("rentalType");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const includeDetails = searchParams.get("includeDetails") === "true";
    const skip = parseInt(searchParams.get("skip") || "0");
    const limit = parseInt(searchParams.get("limit") || "100");

    const rentals = await (includeDetails
      ? rentalManager.getRentalsWithDetails({
          skip,
          limit,
          filters: {
            customerId: customerId || undefined,
            status: status as any,
            rentalType: rentalType as any,
          },
        })
      : rentalManager.getRentals({
          skip,
          limit,
          filters: {
            customerId: customerId || undefined,
            status: status as any,
            rentalType: rentalType as any,
          },
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
        }));

    return NextResponse.json({ success: true, data: rentals });
  } catch (error) {
    console.error("Error fetching rentals:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch rentals" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { items, ...rentalData } = body;

    // 创建租赁记录
    const rental = await rentalManager.createRental(rentalData);

    // 创建租赁明细
    if (items && Array.isArray(items)) {
      for (const item of items) {
        await rentalManager.createRentalItem({
          rentalId: rental.id,
          vehicleId: item.vehicleId as string,
          driverId: item.driverId as string,
          startDate: rental.startDate,
        });
      }
    }

    // 返回完整的租赁记录（包含明细）
    const rentalWithDetails = await rentalManager.getRentalWithDetails(rental.id);

    return NextResponse.json({ success: true, data: rentalWithDetails }, { status: 201 });
  } catch (error) {
    console.error("Error creating rental:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create rental", details: (error as Error).message },
      { status: 500 }
    );
  }
}
