"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function Home() {
  const [stats, setStats] = useState({
    totalVehicles: 0,
    totalCustomers: 0,
    totalDrivers: 0,
    activeRentals: 0,
  });

  useEffect(() => {
    // 获取统计数据
    Promise.all([
      fetch("/api/vehicles?limit=1000").then((r) => r.json()),
      fetch("/api/customers?limit=1000").then((r) => r.json()),
      fetch("/api/drivers?limit=1000").then((r) => r.json()),
      fetch("/api/rentals?status=active&limit=1000").then((r) => r.json()),
    ]).then(([vehicles, customers, drivers, rentals]) => {
      setStats({
        totalVehicles: vehicles.data?.length || 0,
        totalCustomers: customers.data?.length || 0,
        totalDrivers: drivers.data?.length || 0,
        activeRentals: rentals.data?.length || 0,
      });
    });
  }, []);

  const menuItems = [
    {
      title: "车辆管理",
      description: "管理车辆信息、状态和租金标准",
      href: "/vehicles",
      icon: "🚗",
      color: "bg-blue-500",
    },
    {
      title: "客户管理",
      description: "管理客户信息和个人资料",
      href: "/customers",
      icon: "👤",
      color: "bg-green-500",
    },
    {
      title: "司机管理",
      description: "管理司机信息和状态",
      href: "/drivers",
      icon: "👨‍✈️",
      color: "bg-purple-500",
    },
    {
      title: "租赁管理",
      description: "管理租车、还车和租赁记录",
      href: "/rentals",
      icon: "📋",
      color: "bg-orange-500",
    },
    {
      title: "统计报表",
      description: "查看租金统计和租赁情况分析",
      href: "/stats",
      icon: "📊",
      color: "bg-pink-500",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 头部 */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                车辆租续管理系统
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Vehicle Rental Management System
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">
                {new Date().toLocaleDateString("zh-CN", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* 主内容 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 统计卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="车辆总数"
            value={stats.totalVehicles}
            icon="🚗"
            color="text-blue-600"
            bgColor="bg-blue-50"
          />
          <StatCard
            title="客户总数"
            value={stats.totalCustomers}
            icon="👤"
            color="text-green-600"
            bgColor="bg-green-50"
          />
          <StatCard
            title="司机总数"
            value={stats.totalDrivers}
            icon="👨‍✈️"
            color="text-purple-600"
            bgColor="bg-purple-50"
          />
          <StatCard
            title="进行中租赁"
            value={stats.activeRentals}
            icon="📋"
            color="text-orange-600"
            bgColor="bg-orange-50"
          />
        </div>

        {/* 功能菜单 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 p-6 border border-gray-200"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`${item.color} text-white text-3xl p-3 rounded-lg`}
                >
                  {item.icon}
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    {item.title}
                  </h3>
                  <p className="text-sm text-gray-600">{item.description}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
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
  value: number;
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
