import { NextRequest, NextResponse } from "next/server";
import { getDb } from "coze-coding-dev-sdk";
import { rentals, customers, vehicles, drivers, rentalItems } from "@/storage/database/shared/schema";
import { eq } from "drizzle-orm";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const db = await getDb();

    // 获取租赁记录
    const [rental] = await db.select().from(rentals).where(eq(rentals.id, id));
    if (!rental) {
      return NextResponse.json(
        { success: false, error: "Rental not found" },
        { status: 404 }
      );
    }

    // 获取客户信息
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, rental.customerId));

    // 获取租赁明细（包含车辆和司机信息）
    const items = await db
      .select({
        id: rentalItems.id,
        rentalId: rentalItems.rentalId,
        vehicleId: rentalItems.vehicleId,
        driverId: rentalItems.driverId,
        startDate: rentalItems.startDate,
        endDate: rentalItems.endDate,
        rentAmount: rentalItems.rentAmount,
        status: rentalItems.status,
        createdAt: rentalItems.createdAt,
        updatedAt: rentalItems.updatedAt,
        vehicle: {
          id: vehicles.id,
          vehicleType: vehicles.vehicleType,
          vehicleName: vehicles.vehicleName,
          purchaseDate: vehicles.purchaseDate,
          status: vehicles.status,
          dailyRent: vehicles.dailyRent,
          monthlyRent: vehicles.monthlyRent,
          description: vehicles.description,
          createdAt: vehicles.createdAt,
          updatedAt: vehicles.updatedAt,
        },
        driver: {
          id: drivers.id,
          idCard: drivers.idCard,
          name: drivers.name,
          age: drivers.age,
          address: drivers.address,
          phone: drivers.phone,
          licenseNumber: drivers.licenseNumber,
          status: drivers.status,
          createdAt: drivers.createdAt,
          updatedAt: drivers.updatedAt,
        },
      })
      .from(rentalItems)
      .innerJoin(vehicles, eq(rentalItems.vehicleId, vehicles.id))
      .innerJoin(drivers, eq(rentalItems.driverId, drivers.id))
      .where(eq(rentalItems.rentalId, rental.id));

    const rentalWithDetails = {
      ...rental,
      customer: customer!,
      items,
    };

    return NextResponse.json({ success: true, data: rentalWithDetails });
  } catch (error) {
    console.error("Error fetching rental:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch rental", details: (error as Error).message },
      { status: 500 }
    );
  }
}
