import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { Plus, Minus, AlertTriangle } from "lucide-react";

export default function InventoryManagement() {
  const { user } = useAuth();
  const [selectedFishId, setSelectedFishId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [action, setAction] = useState<"add" | "adjust" | "waste">("add");

  const fishTypesQuery = trpc.fishTypes.list.useQuery();
  const inventoryQuery = trpc.inventory.getAll.useQuery();
  const addStockMutation = trpc.inventory.addStock.useMutation();
  const adjustStockMutation = trpc.inventory.adjustStock.useMutation();
  const wasteLogMutation = trpc.inventory.logWaste.useMutation();
  const lowStockQuery = trpc.inventory.checkLowStock.useQuery();

  const handleSubmit = async () => {
    if (!selectedFishId || !quantity) {
      toast.error("يرجى ملء جميع الحقول");
      return;
    }

    try {
      if (action === "add") {
        await addStockMutation.mutateAsync({
          fishTypeId: selectedFishId,
          quantityKg: quantity,
          referenceId: `PO-${Date.now()}`,
          notes: reason,
        });
        toast.success("تمت إضافة المخزون بنجاح");
      } else if (action === "adjust") {
        await adjustStockMutation.mutateAsync({
          fishTypeId: selectedFishId,
          newQuantityKg: quantity,
          reason,
        });
        toast.success("تم تعديل المخزون بنجاح");
      } else if (action === "waste") {
        await wasteLogMutation.mutateAsync({
          fishTypeId: selectedFishId,
          quantityKg: quantity,
          reason,
        });
        toast.success("تم تسجيل الفاقد بنجاح");
      }

      setSelectedFishId(null);
      setQuantity("");
      setReason("");
      inventoryQuery.refetch();
    } catch (error) {
      toast.error("حدث خطأ في العملية");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-6" dir="rtl">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">إدارة المخزون</h1>
          <p className="text-gray-600">مرحباً {user?.name}</p>
        </div>

        {lowStockQuery.data && lowStockQuery.data.length > 0 && (
          <Card className="p-6 mb-8 bg-red-50 border-red-200">
            <div className="flex items-start gap-4">
              <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
              <div className="flex-1">
                <h2 className="text-xl font-bold text-red-800 mb-4">تنبيهات المخزون المنخفض</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {lowStockQuery.data.map((alert: any) => (
                    <div key={alert.fishTypeId} className="p-4 bg-white rounded-lg border border-red-200">
                      <p className="font-bold text-gray-800">{alert.fishName}</p>
                      <p className="text-sm text-gray-600 mt-2">
                        الكمية الحالية: <span className="font-bold text-red-600">{alert.currentQuantity} كغ</span>
                      </p>
                      <p className="text-sm text-gray-600">
                        الحد الأدنى: <span className="font-bold">{alert.minAlertLevel} كغ</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <Card className="p-6 shadow-lg">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">تسجيل حركة</h2>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">نوع العملية</label>
                <Select value={action} onValueChange={(value: any) => setAction(value)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="add">إضافة مخزون</SelectItem>
                    <SelectItem value="adjust">تعديل المخزون</SelectItem>
                    <SelectItem value="waste">تسجيل فاقد</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">نوع السمك</label>
                <Select
                  value={selectedFishId?.toString() || ""}
                  onValueChange={(value) => setSelectedFishId(parseInt(value))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="اختر نوع السمك" />
                  </SelectTrigger>
                  <SelectContent>
                    {fishTypesQuery.data?.map((fish) => (
                      <SelectItem key={fish.id} value={fish.id.toString()}>
                        {fish.nameAr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">الكمية (كغ)</label>
                <Input
                  type="number"
                  step="0.001"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="أدخل الكمية"
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">ملاحظات</label>
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="أدخل السبب أو الملاحظات"
                />
              </div>

              <Button
                onClick={handleSubmit}
                disabled={addStockMutation.isPending || adjustStockMutation.isPending || wasteLogMutation.isPending}
                className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-bold"
              >
                {action === "add" && <Plus className="w-4 h-4 ml-2" />}
                {action === "waste" && <Minus className="w-4 h-4 ml-2" />}
                تسجيل
              </Button>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card className="p-6 shadow-lg">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">قائمة المخزون</h2>

              {inventoryQuery.data && inventoryQuery.data.length > 0 ? (
                <div className="space-y-4">
                  {inventoryQuery.data.map((item: any) => {
                    const fish = fishTypesQuery.data?.find((f) => f.id === item.fishTypeId);
                    const isLow = parseFloat(item.quantityKg) <= parseFloat(fish?.minStockAlertKg || "0");

                    return (
                      <div
                        key={item.id}
                        className={`p-4 rounded-lg border-2 ${
                          isLow ? "bg-red-50 border-red-200" : "bg-green-50 border-green-200"
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-bold text-lg text-gray-800">{fish?.nameAr}</p>
                            <p className="text-sm text-gray-600 mt-1">{fish?.description}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-3xl font-bold text-gray-800">{parseFloat(item.quantityKg).toFixed(2)}</p>
                            <p className="text-sm text-gray-600">كيلوغرام</p>
                            {isLow && <p className="text-xs text-red-600 font-bold mt-2">منخفض</p>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-8">لا توجد بيانات مخزون</p>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
