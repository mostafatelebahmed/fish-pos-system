import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";
import { ShoppingCart, BarChart3, Package, LogOut } from "lucide-react";

export default function Home() {
  const { user, isAuthenticated, logout } = useAuth();
  const [, setLocation] = useLocation();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center p-4">
        <Card className="p-12 max-w-md w-full text-center">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">نظام نقطة البيع</h1>
          <p className="text-gray-600 mb-8">نظام متكامل لإدارة مبيعات السمك</p>
          <Button
            onClick={() => (window.location.href = window.location.origin + "/api/oauth/login")}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold text-lg"
          >
            تسجيل الدخول
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6" dir="rtl">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-start mb-12">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">مرحباً {user?.name}</h1>
            <p className="text-slate-400">نظام إدارة مبيعات السمك</p>
          </div>
          <Button
            onClick={() => logout()}
            variant="outline"
            className="text-white border-white hover:bg-white hover:text-slate-900"
          >
            <LogOut className="w-4 h-4 ml-2" />
            تسجيل الخروج
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card
            className="p-8 bg-gradient-to-br from-blue-600 to-blue-700 border-0 cursor-pointer hover:shadow-xl transition-shadow"
            onClick={() => setLocation("/cashier")}
          >
            <ShoppingCart className="w-12 h-12 text-white mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">نقطة البيع</h2>
            <p className="text-blue-100 mb-6">واجهة البيع السريعة والسهلة</p>
            <Button className="w-full bg-white text-blue-600 hover:bg-blue-50">فتح</Button>
          </Card>

          {(user?.role === "admin" || user?.role === "manager" || user?.role === "owner") && (
            <Card
              className="p-8 bg-gradient-to-br from-purple-600 to-purple-700 border-0 cursor-pointer hover:shadow-xl transition-shadow"
              onClick={() => setLocation("/admin/dashboard")}
            >
              <BarChart3 className="w-12 h-12 text-white mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">لوحة التحكم</h2>
              <p className="text-purple-100 mb-6">التقارير والإحصائيات</p>
              <Button className="w-full bg-white text-purple-600 hover:bg-purple-50">فتح</Button>
            </Card>
          )}

          {(user?.role === "admin" || user?.role === "manager" || user?.role === "owner") && (
            <Card
              className="p-8 bg-gradient-to-br from-green-600 to-green-700 border-0 cursor-pointer hover:shadow-xl transition-shadow"
              onClick={() => setLocation("/admin/inventory")}
            >
              <Package className="w-12 h-12 text-white mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">إدارة المخزون</h2>
              <p className="text-green-100 mb-6">تتبع وإدارة المخزون</p>
              <Button className="w-full bg-white text-green-600 hover:bg-green-50">فتح</Button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
