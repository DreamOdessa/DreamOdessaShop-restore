import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Heart, ShoppingBag, User, LogOut, Shield, Settings, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { useLanguage } from "@/components/language-provider";
import type { User as UserType, Product as ProductType } from "@shared/schema";

export default function ProfilePage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const { data: user, isLoading: userLoading } = useQuery<UserType>({
    queryKey: ['/api/auth/user'],
    retry: false,
  });

  const { data: likedProducts, isLoading: likesLoading } = useQuery<(ProductType & { translations?: any[] })[]>({
    queryKey: ['/api/users/liked-products'],
    enabled: !!user,
  });

  const logoutMutation = useMutation({
    mutationFn: () => {
      window.location.href = '/api/logout';
      return Promise.resolve();
    },
    onSuccess: () => {
      queryClient.clear();
    },
  });

  if (userLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-white">Завантаження...</div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
            <User className="h-16 w-16 text-white/50 mb-4" />
            <h1 className="text-2xl font-bold text-white mb-4">Вхід потрібний</h1>
            <p className="text-white/70 mb-8">Щоб переглянути свій профіль, потрібно авторизуватись</p>
            <Link href="/api/login">
              <Button size="lg" className="bg-white/10 hover:bg-white/20 text-white">
                Увійти
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 relative">
      {/* Vertical Back Button */}
      <div className="fixed left-4 top-1/2 transform -translate-y-1/2 z-50">
        <Link href="/">
          <button 
            className="bg-black/20 hover:bg-black/40 backdrop-blur-sm text-white p-3 rounded-r-lg transition-all duration-300 border border-white/10 hover:border-white/20 group"
            data-testid="button-back-home"
          >
            <ArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform duration-300" />
          </button>
        </Link>
      </div>

      <div className="container mx-auto px-4 py-8 pl-20">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-white mb-2">
              Особистий кабінет
            </h1>
            <p className="text-white/70">
              Керуйте своїм акаунтом та улюбленими товарами
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* User Info */}
            <div className="lg:col-span-1">
              <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
                <CardHeader className="text-center">
                  <div className="flex justify-center mb-4">
                    {user.profileImageUrl ? (
                      <img
                        src={user.profileImageUrl}
                        alt="Profile"
                        className="w-20 h-20 rounded-full object-cover border-4 border-white/20"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center">
                        <User className="h-10 w-10 text-white" />
                      </div>
                    )}
                  </div>
                  <CardTitle className="text-xl">
                    {user.firstName} {user.lastName}
                  </CardTitle>
                  <CardDescription className="text-white/70">
                    {user.email}
                  </CardDescription>
                  <div className="flex justify-center mt-2">
                    <Badge
                      variant={user.role === 'admin' ? 'destructive' : 'secondary'}
                      className={
                        user.role === 'admin'
                          ? 'bg-red-500/20 text-red-300 border-red-300/30'
                          : 'bg-white/10 text-white/80 border-white/20'
                      }
                    >
                      {user.role === 'admin' && <Shield className="h-3 w-3 mr-1" />}
                      {user.role === 'admin' ? 'Адміністратор' : 'Користувач'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Separator className="bg-white/20" />
                  <div className="space-y-2">
                    <Button
                      variant="ghost"
                      className="w-full justify-start hover:bg-white/10 text-white"
                      asChild
                    >
                      <Link href="/profile/settings">
                        <Settings className="h-4 w-4 mr-2" />
                        Налаштування
                      </Link>
                    </Button>
                    {user.role === 'admin' && (
                      <Button
                        variant="ghost"
                        className="w-full justify-start hover:bg-white/10 text-white"
                        asChild
                      >
                        <Link href="/admin">
                          <Shield className="h-4 w-4 mr-2" />
                          Адмін панель
                        </Link>
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      className="w-full justify-start hover:bg-red-500/10 text-red-300"
                      onClick={() => logoutMutation.mutate()}
                      disabled={logoutMutation.isPending}
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      {logoutMutation.isPending ? 'Вихід...' : 'Вийти'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Liked Products */}
            <div className="lg:col-span-2">
              <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Heart className="h-5 w-5 mr-2" />
                    Улюблені товари
                  </CardTitle>
                  <CardDescription className="text-white/70">
                    Ваші обрані продукти
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {likesLoading ? (
                    <div className="text-center py-8">
                      <div className="text-white/70">Завантаження...</div>
                    </div>
                  ) : likedProducts?.length ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {likedProducts.map((product) => (
                        <Link key={product.id} href={`/products/${product.slug}`}>
                          <div className="p-4 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
                            {product.imageUrl && (
                              <img
                                src={product.imageUrl}
                                alt=""
                                className="w-full h-32 object-cover rounded mb-3"
                              />
                            )}
                            <h3 className="font-semibold text-white mb-1">
                              {product.translations?.[0]?.name || 'Продукт'}
                            </h3>
                            <p className="text-2xl font-bold text-orange-400">
                              ₴{parseFloat(product.price).toFixed(0)}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Heart className="h-12 w-12 text-white/20 mx-auto mb-3" />
                      <p className="text-white/70">Ще немає улюблених товарів</p>
                      <p className="text-sm text-white/50 mt-2">
                        Додайте товари до улюблених, щоб швидко їх знайти
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Shopping History placeholder */}
              <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white mt-6">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <ShoppingBag className="h-5 w-5 mr-2" />
                    Історія покупок
                  </CardTitle>
                  <CardDescription className="text-white/70">
                    Ваші попередні замовлення
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <ShoppingBag className="h-12 w-12 text-white/20 mx-auto mb-3" />
                    <p className="text-white/70">Поки що немає покупок</p>
                    <p className="text-sm text-white/50 mt-2">
                      Коли ви зробите замовлення, воно з'явиться тут
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}