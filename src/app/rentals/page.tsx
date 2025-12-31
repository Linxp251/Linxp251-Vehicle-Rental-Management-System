"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Rental, RentalWithDetails, Customer, Vehicle, Driver } from "@/storage/database";

export default function RentalsPage() {
  const [rentals, setRentals] = useState<RentalWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [selectedRental, setSelectedRental] = useState<RentalWithDetails | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [returnDate, setReturnDate] = useState(new Date().toISOString().split("T")[0]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [availableVehicles, setAvailableVehicles] = useState<Vehicle[]>([]);
  const [availableDrivers, setAvailableDrivers] = useState<Driver[]>([]);
  const [selectedVehicles, setSelectedVehicles] = useState<string[]>([]);
  const [selectedDrivers, setSelectedDrivers] = useState<{ [key: string]: string }>({});
  const [formData, setFormData] = useState({
    customerId: "",
    rentalType: "daily",
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    deposit: "",
    notes: "",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [rentalsRes, customersRes, vehiclesRes, driversRes] = await Promise.all([
        fetch("/api/rentals?includeDetails=true"),
        fetch("/api/customers?limit=1000"),
        fetch("/api/vehicles?status=available&limit=1000"),
        fetch("/api/drivers?status=available&limit=1000"),
      ]);

      const [rentalsJson, customersJson, vehiclesJson, driversJson] = await Promise.all([
        rentalsRes.json(),
        customersRes.json(),
        vehiclesRes.json(),
        driversRes.json(),
      ]);

      if (rentalsJson.success) setRentals(rentalsJson.data);
      if (customersJson.success) setCustomers(customersJson.data);
      if (vehiclesJson.success) setAvailableVehicles(vehiclesJson.data);
      if (driversJson.success) setAvailableDrivers(driversJson.data);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedVehicles.length === 0) {
      alert("请至少选择一辆车");
      return;
    }

    if (selectedVehicles.some((vid) => !selectedDrivers[vid])) {
      alert("请为每辆车选择司机");
      return;
    }

    try {
      const items = selectedVehicles.map((vehicleId) => ({
        vehicleId,
        driverId: selectedDrivers[vehicleId],
      }));

      const data = {
        ...formData,
        deposit: parseFloat(formData.deposit),
        startDate: new Date(formData.startDate).toISOString(),
        endDate: formData.endDate ? new Date(formData.endDate).toISOString() : null,
        items,
      };

      await fetch("/api/rentals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      setShowModal(false);
      setFormData({
        customerId: "",
        rentalType: "daily",
        startDate: new Date().toISOString().split("T")[0],
        endDate: "",
        deposit: "",
        notes: "",
      });
      setSelectedVehicles([]);
      setSelectedDrivers({});
      loadData();
    } catch (error) {
      console.error("Failed to create rental:", error);
      alert("创建失败，请重试");
    }
  };

  const handleCompleteRental = (rental: RentalWithDetails) => {
    // 只显示未归还的车辆
    const activeItems = rental.items.filter(item => item.status !== "completed");
    setSelectedRental({ ...rental, items: activeItems });
    setSelectedItemIds(activeItems.map(item => item.id)); // 默认全选
    setReturnDate(new Date().toISOString().split("T")[0]);
    setShowCompleteModal(true);
  };

  const handleCompleteItems = async () => {
    if (!selectedRental || selectedItemIds.length === 0) {
      alert("请至少选择一辆车");
      return;
    }

    // 计算选中车辆的租金
    const totalRent = selectedRental.items
      .filter(item => selectedItemIds.includes(item.id))
      .reduce((sum, item) => {
        const dailyRent = parseFloat(item.vehicle.dailyRent);
        const monthlyRent = item.vehicle.monthlyRent ? parseFloat(item.vehicle.monthlyRent) : null;

        if (selectedRental.rentalType === "daily") {
          const startDate = new Date(selectedRental.startDate);
          const end = new Date(returnDate);
          const days = Math.ceil((end.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
          return sum + (days * dailyRent);
        } else if (selectedRental.rentalType === "monthly" && monthlyRent) {
          return sum + monthlyRent;
        }
        return sum;
      }, 0);

    const confirmMessage = `确认还车吗？\n\n` +
      `结束日期：${returnDate}\n` +
      `归还车辆数量：${selectedItemIds.length}\n` +
      `租金：¥${totalRent.toFixed(2)}`;

    if (!confirm(confirmMessage)) return;

    try {
      await fetch(`/api/rentals/${selectedRental.id}/complete-items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemIds: selectedItemIds,
          endDate: new Date(returnDate).toISOString(),
          rentalType: selectedRental.rentalType
        }),
      });

      setShowCompleteModal(false);
      loadData();
    } catch (error) {
      console.error("Failed to complete rental items:", error);
      alert("还车失败，请重试");
    }
  };


  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { label: "进行中", color: "bg-blue-100 text-blue-800" },
      completed: { label: "已完成", color: "bg-green-100 text-green-800" },
      cancelled: { label: "已取消", color: "bg-gray-100 text-gray-800" },
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.active;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({
      customerId: "",
      rentalType: "daily",
      startDate: new Date().toISOString().split("T")[0],
      endDate: "",
      deposit: "",
      notes: "",
    });
    setSelectedVehicles([]);
    setSelectedDrivers({});
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <Link href="/" className="text-blue-600 hover:underline text-sm">
                ← 返回首页
              </Link>
              <h1 className="text-2xl font-bold text-gray-900 mt-2">租赁管理</h1>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              创建租赁
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-gray-500">加载中...</div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    客户
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    租赁类型
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    开始日期
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    车辆信息
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    押金
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    总租金
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    状态
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {rentals.map((rental) => (
                  <tr key={rental.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {rental.customer.name}
                      </div>
                      <div className="text-sm text-gray-500">{rental.customer.phone}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {rental.rentalType === "daily" ? "日租" : "包月"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(rental.startDate).toLocaleDateString("zh-CN")}
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        {rental.items.map((item, idx) => (
                          <div key={item.id} className="flex items-center gap-2">
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 text-blue-600 text-xs">
                              {idx + 1}
                            </span>
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {item.vehicle.vehicleName}
                              </div>
                              <div className="text-xs text-gray-500">
                                {item.vehicle.vehicleType} · 司机：{item.driver.name}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ¥{parseFloat(rental.deposit).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {rental.totalRent ? `¥${parseFloat(rental.totalRent).toFixed(2)}` : "-"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(rental.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {rental.status === "active" && (
                        <button
                          onClick={() => handleCompleteRental(rental)}
                          className="text-green-600 hover:text-green-900"
                        >
                          还车
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {rentals.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-6 py-12 text-center text-sm text-gray-500"
                    >
                      暂无租赁记录，点击"创建租赁"添加
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">创建租赁</h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    客户 <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.customerId}
                    onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">请选择客户</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} - {c.phone}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    租赁模式 <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.rentalType}
                    onChange={(e) => setFormData({ ...formData, rentalType: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="daily">日租</option>
                    <option value="monthly">包月</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    开始日期 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    押金（元）<span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    min="0"
                    value={formData.deposit}
                    onChange={(e) => setFormData({ ...formData, deposit: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  选择车辆和司机 <span className="text-red-500">*</span>
                </label>
                <div className="space-y-3">
                  {availableVehicles.map((vehicle) => {
                    const dailyRent = parseFloat(vehicle.dailyRent);
                    const monthlyRent = vehicle.monthlyRent ? parseFloat(vehicle.monthlyRent) : null;
                    const rentDisplay = formData.rentalType === "daily"
                      ? `日租 ¥${dailyRent.toFixed(2)}`
                      : monthlyRent ? `包月 ¥${monthlyRent.toFixed(2)}` : "未定价";

                    return (
                      <div key={vehicle.id} className="flex items-center gap-4 p-3 border border-gray-200 rounded-lg">
                        <input
                          type="checkbox"
                          checked={selectedVehicles.includes(vehicle.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedVehicles([...selectedVehicles, vehicle.id]);
                            } else {
                              setSelectedVehicles(selectedVehicles.filter((id) => id !== vehicle.id));
                              const newDrivers = { ...selectedDrivers };
                              delete newDrivers[vehicle.id];
                              setSelectedDrivers(newDrivers);
                            }
                          }}
                          className="w-4 h-4 text-blue-600"
                        />
                        <div className="flex-1">
                          <div className="text-sm font-medium text-gray-900">{vehicle.vehicleName}</div>
                          <div className="text-sm text-gray-500">
                            {vehicle.vehicleType} - {rentDisplay}
                          </div>
                        </div>
                        {selectedVehicles.includes(vehicle.id) && (
                          <select
                            required
                            value={selectedDrivers[vehicle.id] || ""}
                            onChange={(e) =>
                              setSelectedDrivers({ ...selectedDrivers, [vehicle.id]: e.target.value })
                            }
                            className="w-48 px-3 py-1 border border-gray-300 rounded text-sm"
                          >
                            <option value="">选择司机</option>
                            {availableDrivers.map((driver) => (
                              <option key={driver.id} value={driver.id}>{driver.name}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                  {availableVehicles.length === 0 && (
                    <div className="text-sm text-gray-500">暂无可租车辆</div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  备注
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="请输入备注信息"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  创建租赁
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCompleteModal && selectedRental && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">还车 - 选择车辆</h2>
              <button
                onClick={() => setShowCompleteModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  还车日期 <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  选择要归还的车辆 <span className="text-red-500">*</span>
                </label>
                <div className="space-y-3">
                  {selectedRental.items.filter(item => item.status !== "completed").map((item) => {
                    const dailyRent = parseFloat(item.vehicle.dailyRent);
                    const monthlyRent = item.vehicle.monthlyRent ? parseFloat(item.vehicle.monthlyRent) : null;
                    const startDate = new Date(selectedRental.startDate);
                    const endDate = new Date(returnDate);
                    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
                    const estimatedRent = selectedRental.rentalType === "daily"
                      ? days * dailyRent
                      : (monthlyRent || 0);

                    return (
                      <div key={item.id} className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors">
                        <input
                          type="checkbox"
                          checked={selectedItemIds.includes(item.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedItemIds([...selectedItemIds, item.id]);
                            } else {
                              setSelectedItemIds(selectedItemIds.filter((id) => id !== item.id));
                            }
                          }}
                          className="w-5 h-5 text-blue-600"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-gray-900">{item.vehicle.vehicleName}</span>
                            <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded">{item.vehicle.vehicleType}</span>
                          </div>
                          <div className="text-sm text-gray-500 mt-1">
                            司机：{item.driver.name} · 开始日期：{startDate.toLocaleDateString("zh-CN")}
                          </div>
                          <div className="text-sm text-gray-900 mt-1">
                            {selectedRental.rentalType === "daily"
                              ? `日租 ¥${dailyRent.toFixed(2)} × ${days}天 = ¥${estimatedRent.toFixed(2)}`
                              : `包月 ¥${monthlyRent?.toFixed(2) || "0.00"}`
                            }
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-sm text-gray-600">
                  已选择 <span className="font-semibold text-gray-900">{selectedItemIds.length}</span> 辆车，
                  预计租金 <span className="font-semibold text-gray-900">
                    ¥{selectedRental.items
                      .filter(item => selectedItemIds.includes(item.id))
                      .reduce((sum, item) => {
                        const dailyRent = parseFloat(item.vehicle.dailyRent);
                        const monthlyRent = item.vehicle.monthlyRent ? parseFloat(item.vehicle.monthlyRent) : null;
                        const startDate = new Date(selectedRental.startDate);
                        const endDate = new Date(returnDate);
                        const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
                        const estimatedRent = selectedRental.rentalType === "daily"
                          ? days * dailyRent
                          : (monthlyRent || 0);
                        return sum + estimatedRent;
                      }, 0).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowCompleteModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleCompleteItems}
                  disabled={selectedItemIds.length === 0}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  确认还车
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
