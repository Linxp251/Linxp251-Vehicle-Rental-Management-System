import { NextRequest, NextResponse } from "next/server";
import { rentalManager } from "@/storage/database";
import { getDb } from "coze-coding-dev-sdk";
import { rentals, customers, vehicles, drivers, rentalItems } from "@/storage/database/shared/schema";
import { eq, and, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";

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

    const db = await getDb();
    const conditions: SQL[] = [];

    if (customerId) {
      conditions.push(eq(rentals.customerId, customerId));
    }
    if (status) {
      conditions.push(eq(rentals.status, status));
    }
    if (rentalType) {
      conditions.push(eq(rentals.rentalType, rentalType));
    }

    let rentalsList;
    if (conditions.length > 0) {
      rentalsList = await db
        .select()
        .from(rentals)
        .where(and(...conditions))
        .limit(limit)
        .offset(skip);
    } else {
      rentalsList = await db
        .select()
        .from(rentals)
        .limit(limit)
        .offset(skip);
    }

    let rentalsData;

    if (includeDetails) {
      const results = [];

      for (const rental of rentalsList) {
        const [customer] = await db
          .select()
          .from(customers)
          .where(eq(customers.id, rental.customerId));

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

        results.push({
          ...rental,
          customer: customer!,
          items,
        });
      }

      rentalsData = results;
    } else {
      rentalsData = rentalsList;
    }

    return NextResponse.json({ success: true, data: rentalsData });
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
          endDate: rental.endDate,
          rentalType: rental.rentalType,
          status: "active",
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
