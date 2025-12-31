"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface RentStatistics {
  totalRentals: number;
  totalRevenue: string;
  dailyRentals: number;
  monthlyRentals: number;
}

interface VehicleRentalStats {
  vehicleId: string;
  vehicleName: string;
  rentalCount: number;
  totalRevenue: string;
}

export default function StatsPage() {
  const [rentStats, setRentStats] = useState<RentStatistics | null>(null);
  const [vehicleStats, setVehicleStats] = useState<VehicleRentalStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
  });

  const loadStats = async () => {
    setLoading(true);
    try {
      const [rentRes, vehicleRes] = await Promise.all([
        fetch(`/api/stats/rentals?startDate=${dateRange.startDate}&endDate=${dateRange.endDate}`),
        fetch("/api/stats/vehicles"),
      ]);

      const [rentJson, vehicleJson] = await Promise.all([
        rentRes.json(),
        vehicleRes.json(),
      ]);

      if (rentJson.success) setRentStats(rentJson.data);
      if (vehicleJson.success) setVehicleStats(vehicleJson.data);
    } catch (error) {
      console.error("Failed to load stats:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [dateRange]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <Link href="/" className="text-blue-600 hover:underline text-sm">
                ← 返回首页
              </Link>
              <h1 className="text-2xl font-bold text-gray-900 mt-2">统计报表</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 日期筛选 */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6 border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">日期范围</h2>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                开始日期
              </label>
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) =>
                  setDateRange({ ...dateRange, startDate: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                结束日期
              </label>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) =>
                  setDateRange({ ...dateRange, endDate: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={loadStats}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors h-10"
              >
                查询
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="text-gray-500">加载中...</div>
          </div>
        ) : (
          <>
            {/* 租金统计 */}
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">租金统计</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <StatCard
                  title="总订单数"
                  value={rentStats?.totalRentals || 0}
                  icon="📋"
                  color="text-blue-600"
                  bgColor="bg-blue-50"
                />
                <StatCard
                  title="总收入"
                  value={`¥${rentStats?.totalRevenue || "0.00"}`}
                  icon="💰"
                  color="text-green-600"
                  bgColor="bg-green-50"
                />
                <StatCard
                  title="日租订单"
                  value={rentStats?.dailyRentals || 0}
                  icon="📅"
                  color="text-purple-600"
                  bgColor="bg-purple-50"
                />
                <StatCard
                  title="包月订单"
                  value={rentStats?.monthlyRentals || 0}
                  icon="🗓️"
                  color="text-orange-600"
                  bgColor="bg-orange-50"
                />
              </div>
            </div>

            {/* 车辆租赁情况 */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">车辆租赁情况</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        排名
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        车辆名称
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        租赁次数
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        总收入
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {vehicleStats.map((stat, index) => (
                      <tr key={stat.vehicleId} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {index < 3 ? (
                              <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                                index === 0 ? "bg-yellow-400 text-white" :
                                index === 1 ? "bg-gray-300 text-white" :
                                "bg-orange-400 text-white"
                              }`}>
                                {index + 1}
                              </span>
                            ) : (
                              <span className="text-sm text-gray-900 ml-2">{index + 1}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {stat.vehicleName}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {stat.rentalCount} 次
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          ¥{parseFloat(stat.totalRevenue).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                    {vehicleStats.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-6 py-12 text-center text-sm text-gray-500"
                        >
                          暂无数据
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
  bgColor,
}: {
  title: string;
  value: string | number;
  icon: string;
  color: string;
  bgColor: string;
}) {
  return (
    <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
        </div>
        <div className={`${bgColor} ${color} text-4xl p-3 rounded-lg`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
