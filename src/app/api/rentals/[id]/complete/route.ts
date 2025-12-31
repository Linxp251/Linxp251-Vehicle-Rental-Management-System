import { NextRequest, NextResponse } from "next/server";
import { rentalManager } from "@/storage/database";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { endDate, totalRent } = body;

    const rental = await rentalManager.completeRental(
      id,
      new Date(endDate),
      parseFloat(totalRent)
    );

    if (!rental) {
      return NextResponse.json(
        { success: false, error: "Rental not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: rental });
  } catch (error) {
    console.error("Error completing rental:", error);
    return NextResponse.json(
      { success: false, error: "Failed to complete rental" },
      { status: 500 }
    );
  }
}
