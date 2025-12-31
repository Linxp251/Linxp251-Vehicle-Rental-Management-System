import { NextRequest, NextResponse } from "next/server";
import { rentalManager } from "@/storage/database";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const searchParams = request.nextUrl.searchParams;
    const includeDetails = searchParams.get("includeDetails") === "true";

    const rental = includeDetails
      ? await rentalManager.getRentalWithDetails(id)
      : await rentalManager.getRentalById(id);

    if (!rental) {
      return NextResponse.json(
        { success: false, error: "Rental not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: rental });
  } catch (error) {
    console.error("Error fetching rental:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch rental" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const rental = await rentalManager.updateRental(id, body);

    if (!rental) {
      return NextResponse.json(
        { success: false, error: "Rental not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: rental });
  } catch (error) {
    console.error("Error updating rental:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update rental" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const success = await rentalManager.deleteRental(id);

    if (!success) {
      return NextResponse.json(
        { success: false, error: "Rental not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting rental:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete rental" },
      { status: 500 }
    );
  }
}
