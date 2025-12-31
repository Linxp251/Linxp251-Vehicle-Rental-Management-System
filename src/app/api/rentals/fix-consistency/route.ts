import { NextRequest, NextResponse } from "next/server";
import { rentalManager } from "@/storage/database";

export async function POST(request: NextRequest) {
  try {
    const result = await rentalManager.checkAndFixDataConsistency();

    return NextResponse.json({
      success: true,
      data: {
        message: `数据一致性检查完成`,
        ...result,
      },
    });
  } catch (error) {
    console.error("Error fixing data consistency:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fix data consistency" },
      { status: 500 }
    );
  }
}
