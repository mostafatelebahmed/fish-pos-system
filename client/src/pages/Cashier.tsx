import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { ShoppingCart, Scale, Printer, Send } from "lucide-react";

interface CartItem {
  fishTypeId: number;
  fishName: string;
  quantityKg: number;
  pricePerKg: number;
  subtotal: number;
}

export default function Cashier() {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedFishId, setSelectedFishId] = useState<number | null>(null);
  const [weight, setWeight] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card" | "transfer" | "other">("cash");

  const fishTypesQuery = trpc.fishTypes.list.useQuery();
  const pricingQuery = trpc.pricing.getTodayPrice.useQuery(
    { fishTypeId: selectedFishId || 0 },
    { enabled: selectedFishId !== null }
  );
  const scaleQuery = trpc.scale.readWeight.useQuery();
  const createSaleMutation = trpc.sales.createSale.useMutation();

  // Fetch weight from scale
  const handleReadWeight = async () => {
    try {
      const result = await scaleQuery.refetch();
      if (result.data) {
        setWeight(result.data.toFixed(3));
        toast.success(`وزن مقروء: ${result.data.toFixed(3)} كغ`);
      }
    } catch (error) {
      toast.error("خطأ في قراءة الوزن من الميزان");
    }
  };

  // Add item to cart
  const handleAddToCart = () => {
    if (!selectedFishId || !weight || !pricingQuery.data) {
      toast.error("يرجى تحديد نوع السمك والوزن والسعر");
      return;
    }

    const fish = fishTypesQuery.data?.find((f) => f.id === selectedFishId);
    if (!fish) return;

    const weightKg = parseFloat(weight);
    const pricePerKg = parseFloat(pricingQuery.data);
    const subtotal = weightKg * pricePerKg;

    const newItem: CartItem = {
      fishTypeId: selectedFishId,
      fishName: fish.nameAr,
      quantityKg: weightKg,
      pricePerKg,
      subtotal,
    };

    setCart([...cart, newItem]);
    setWeight("");
    setSelectedFishId(null);
    toast.success(`تمت إضافة ${fish.nameAr} إلى السلة`);
  };

  // Remove item from cart
  const handleRemoveFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  // Complete sale
  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      toast.error("السلة فارغة");
      return;
    }

    try {
      await createSaleMutation.mutateAsync({
        items: cart.map((item) => ({
          fishTypeId: item.fishTypeId,
          quantityKg: item.quantityKg.toFixed(3),
        })),
        paymentMethod,
        customerPhone: customerPhone || undefined,
        customerName: customerName || undefined,
      });

      toast.success("تمت العملية بنجاح");
      setCart([]);
      setCustomerPhone("");
      setCustomerName("");
    } catch (error) {
      toast.error("خطأ في إتمام العملية");
    }
  };

  const totalAmount = cart.reduce((sum, item) => sum + item.subtotal, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4" dir="rtl">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">نقطة البيع</h1>
          <p className="text-gray-600">مرحباً {user?.name}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Product Selection */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6 shadow-lg">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">اختيار المنتج</h2>

              {/* Fish Type Selection */}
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

              {/* Price Display */}
              {pricingQuery.data && (
                <div className="mb-6 p-4 bg-green-50 rounded-lg border border-green-200">
                  <p className="text-sm text-gray-600">السعر اليومي للكيلوغرام</p>
                  <p className="text-3xl font-bold text-green-600">{pricingQuery.data} ريال</p>
                </div>
              )}

              {/* Weight Input */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">الوزن (كغ)</label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    step="0.001"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="أدخل الوزن"
                    className="flex-1"
                  />
                  <Button
                    onClick={handleReadWeight}
                    className="bg-blue-600 hover:bg-blue-700"
                    disabled={scaleQuery.isLoading}
                  >
                    <Scale className="w-4 h-4 ml-2" />
                    قراءة
                  </Button>
                </div>
              </div>

              {/* Add to Cart Button */}
              <Button
                onClick={handleAddToCart}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-lg font-bold text-lg"
              >
                <ShoppingCart className="w-5 h-5 ml-2" />
                إضافة إلى السلة
              </Button>
            </Card>

            {/* Cart Items */}
            <Card className="p-6 shadow-lg">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">السلة</h2>

              {cart.length === 0 ? (
                <p className="text-center text-gray-500 py-8">السلة فارغة</p>
              ) : (
                <div className="space-y-4">
                  {cart.map((item, index) => (
                    <div key={index} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-bold text-gray-800">{item.fishName}</p>
                        <p className="text-sm text-gray-600">
                          {item.quantityKg.toFixed(3)} كغ × {item.pricePerKg} ريال
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg text-gray-800">{item.subtotal.toFixed(2)} ريال</p>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRemoveFromCart(index)}
                          className="mt-2"
                        >
                          حذف
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Right: Checkout */}
          <div className="space-y-6">
            <Card className="p-6 shadow-lg sticky top-4">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">الدفع</h2>

              {/* Customer Info */}
              <div className="mb-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">اسم العميل</label>
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="اختياري"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">رقم الهاتف</label>
                  <Input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="اختياري"
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">طريقة الدفع</label>
                <Select
                  value={paymentMethod}
                  onValueChange={(value: any) => setPaymentMethod(value)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">نقداً</SelectItem>
                    <SelectItem value="card">بطاقة</SelectItem>
                    <SelectItem value="transfer">تحويل بنكي</SelectItem>
                    <SelectItem value="other">أخرى</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Total */}
              <div className="mb-6 p-4 bg-blue-50 rounded-lg border-2 border-blue-300">
                <p className="text-sm text-gray-600 mb-2">الإجمالي</p>
                <p className="text-4xl font-bold text-blue-600">{totalAmount.toFixed(2)} ريال</p>
              </div>

              {/* Complete Sale Button */}
              <Button
                onClick={handleCompleteSale}
                disabled={cart.length === 0 || createSaleMutation.isPending}
                className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-bold text-lg mb-3"
              >
                <Send className="w-5 h-5 ml-2" />
                إتمام العملية
              </Button>

              {/* Print Button */}
              <Button
                variant="outline"
                className="w-full py-3 rounded-lg font-bold"
              >
                <Printer className="w-5 h-5 ml-2" />
                طباعة الإيصال
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
