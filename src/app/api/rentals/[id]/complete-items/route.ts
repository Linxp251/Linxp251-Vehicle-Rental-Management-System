import { NextRequest, NextResponse } from "next/server";
import { rentalManager } from "@/storage/database";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { itemIds, endDate, rentalType } = body;

    if (!itemIds || !Array.isArray(itemIds) || itemIds.length === 0) {
      return NextResponse.json(
        { success: false, error: "请选择要归还的车辆" },
        { status: 400 }
      );
    }

    if (!endDate) {
      return NextResponse.json(
        { success: false, error: "请提供还车日期" },
        { status: 400 }
      );
    }

    const result = await rentalManager.completeRentalItems(
      id,
      itemIds,
      new Date(endDate),
      rentalType
    );

    if (!result.updatedRental) {
      return NextResponse.json(
        { success: false, error: "租赁记录不存在" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error("Error completing rental items:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to complete rental items"
      },
      { status: 500 }
    );
  }
}
