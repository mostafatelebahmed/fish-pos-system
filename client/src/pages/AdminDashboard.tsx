import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Download, TrendingUp, Package, DollarSign } from "lucide-react";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [startDate, setStartDate] = useState(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);

  const salesReportQuery = trpc.reports.salesReport.useQuery({ startDate, endDate });
  const bestSellingQuery = trpc.reports.bestSellingFish.useQuery({ startDate, endDate });
  const inventoryQuery = trpc.reports.inventoryStatus.useQuery();

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

  const handleExportPDF = () => {
    toast.success("جاري تصدير PDF...");
    // Implementation would use a PDF library
  };

  const handleExportExcel = () => {
    toast.success("جاري تصدير Excel...");
    // Implementation would use a spreadsheet library
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6" dir="rtl">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">لوحة التحكم</h1>
          <p className="text-slate-400">مرحباً {user?.name}</p>
        </div>

        {/* Date Range Filter */}
        <Card className="p-6 mb-8 bg-slate-800 border-slate-700">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-semibold text-white mb-2">من التاريخ</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-white mb-2">إلى التاريخ</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
            </div>
            <div className="flex items-end gap-2">
              <Button onClick={handleExportPDF} className="flex-1 bg-blue-600 hover:bg-blue-700">
                <Download className="w-4 h-4 ml-2" />
                PDF
              </Button>
              <Button onClick={handleExportExcel} className="flex-1 bg-green-600 hover:bg-green-700">
                <Download className="w-4 h-4 ml-2" />
                Excel
              </Button>
            </div>
          </div>
        </Card>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 bg-gradient-to-br from-blue-600 to-blue-700 border-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm mb-2">إجمالي المبيعات</p>
                <p className="text-4xl font-bold text-white">
                  {salesReportQuery.data?.totalSales.toFixed(2) || "0"} ريال
                </p>
              </div>
              <DollarSign className="w-12 h-12 text-blue-200 opacity-50" />
            </div>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-green-600 to-green-700 border-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm mb-2">عدد المعاملات</p>
                <p className="text-4xl font-bold text-white">
                  {salesReportQuery.data?.totalTransactions || "0"}
                </p>
              </div>
              <TrendingUp className="w-12 h-12 text-green-200 opacity-50" />
            </div>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-purple-600 to-purple-700 border-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm mb-2">متوسط المعاملة</p>
                <p className="text-4xl font-bold text-white">
                  {salesReportQuery.data
                    ? (salesReportQuery.data.totalSales / (salesReportQuery.data.totalTransactions || 1)).toFixed(2)
                    : "0"}{" "}
                  ريال
                </p>
              </div>
              <Package className="w-12 h-12 text-purple-200 opacity-50" />
            </div>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Best Selling Fish */}
          <Card className="p-6 bg-slate-800 border-slate-700">
            <h2 className="text-xl font-bold text-white mb-6">أفضل أنواع السمك</h2>
            {bestSellingQuery.data && bestSellingQuery.data.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={bestSellingQuery.data.slice(0, 5)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                  <XAxis dataKey="fishTypeId" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569", borderRadius: "8px" }}
                    labelStyle={{ color: "#e2e8f0" }}
                  />
                  <Bar dataKey="totalQuantity" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-slate-400 text-center py-8">لا توجد بيانات</p>
            )}
          </Card>

          {/* Inventory Status */}
          <Card className="p-6 bg-slate-800 border-slate-700">
            <h2 className="text-xl font-bold text-white mb-6">حالة المخزون</h2>
            {inventoryQuery.data && inventoryQuery.data.length > 0 ? (
              <div className="space-y-3">
                {inventoryQuery.data.slice(0, 5).map((item: any, index) => (
                  <div key={index} className="flex justify-between items-center p-3 bg-slate-700 rounded-lg">
                    <span className="text-slate-200">{item.fish?.nameAr || "Unknown"}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-bold">{parseFloat(item.quantityKg).toFixed(2)} كغ</span>
                      {item.isLowStock && <span className="px-2 py-1 bg-red-600 text-white text-xs rounded">منخفض</span>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 text-center py-8">لا توجد بيانات</p>
            )}
          </Card>
        </div>

        {/* Detailed Sales Table */}
        <Card className="p-6 bg-slate-800 border-slate-700">
          <h2 className="text-xl font-bold text-white mb-6">تفاصيل المبيعات</h2>
          {salesReportQuery.data?.invoices && salesReportQuery.data.invoices.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="text-right py-3 px-4 text-slate-300 font-semibold">رقم الفاتورة</th>
                    <th className="text-right py-3 px-4 text-slate-300 font-semibold">التاريخ</th>
                    <th className="text-right py-3 px-4 text-slate-300 font-semibold">المبلغ</th>
                    <th className="text-right py-3 px-4 text-slate-300 font-semibold">طريقة الدفع</th>
                    <th className="text-right py-3 px-4 text-slate-300 font-semibold">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {salesReportQuery.data.invoices.slice(0, 10).map((invoice: any) => (
                    <tr key={invoice.id} className="border-b border-slate-700 hover:bg-slate-700">
                      <td className="py-3 px-4 text-slate-200">{invoice.invoiceNumber}</td>
                      <td className="py-3 px-4 text-slate-200">
                        {new Date(invoice.createdAt).toLocaleDateString("ar-SA")}
                      </td>
                      <td className="py-3 px-4 text-slate-200 font-bold">{parseFloat(invoice.totalAmountSAR).toFixed(2)} ريال</td>
                      <td className="py-3 px-4 text-slate-200">{invoice.paymentMethod}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-3 py-1 rounded text-xs font-semibold ${
                            invoice.status === "completed"
                              ? "bg-green-600 text-white"
                              : invoice.status === "cancelled"
                              ? "bg-red-600 text-white"
                              : "bg-yellow-600 text-white"
                          }`}
                        >
                          {invoice.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-slate-400 text-center py-8">لا توجد بيانات</p>
          )}
        </Card>
      </div>
    </div>
  );
}
