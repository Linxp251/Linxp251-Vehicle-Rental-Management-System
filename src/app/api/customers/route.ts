import { NextRequest, NextResponse } from "next/server";
import { customerManager } from "@/storage/database";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const name = searchParams.get("name");
    const idCard = searchParams.get("idCard");
    const search = searchParams.get("search");
    const skip = parseInt(searchParams.get("skip") || "0");
    const limit = parseInt(searchParams.get("limit") || "100");

    const customers = await customerManager.getCustomers({
      skip,
      limit,
      filters: {
        name: name || undefined,
        idCard: idCard || undefined,
      },
      search: search || undefined,
    });

    return NextResponse.json({ success: true, data: customers });
  } catch (error) {
    console.error("Error fetching customers:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch customers" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const customer = await customerManager.createCustomer(body);
    return NextResponse.json({ success: true, data: customer }, { status: 201 });
  } catch (error) {
    console.error("Error creating customer:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create customer" },
      { status: 500 }
    );
  }
}
