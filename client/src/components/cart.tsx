import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ShoppingCart, Plus, Minus, Trash2 } from "lucide-react";
import { OrderModal } from "./order-modal";
import { useLanguage } from "@/components/language-provider";
import type { CartItem, Product, ProductTranslation } from "@shared/schema";

interface CartProps {
  language: string;
}

type CartItemWithProduct = CartItem & {
  product?: Product & { translations?: ProductTranslation[] };
};

export function Cart({ language }: CartProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const queryClient = useQueryClient();
  const { t } = useLanguage();

  const { data: cartItems = [], isLoading } = useQuery<CartItemWithProduct[]>({
    queryKey: ['/api/cart'],
  });

  const updateQuantityMutation = useMutation({
    mutationFn: async ({ id, quantity }: { id: string; quantity: number }) => {
      return apiRequest("PUT", `/api/cart/${id}`, { quantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/cart/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
    },
  });

  const clearCartMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", '/api/cart');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
    },
  });

  const updateQuantity = (id: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeItemMutation.mutate(id);
    } else {
      updateQuantityMutation.mutate({ id, quantity: newQuantity });
    }
  };

  const removeItem = (id: string) => {
    removeItemMutation.mutate(id);
  };

  const clearCart = () => {
    clearCartMutation.mutate();
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => {
      if (!item.product) return total;
      const price = getPriceForPackage(item.product, item.packageSize);
      return total + (price * item.quantity);
    }, 0);
  };

  const getPriceForPackage = (product: Product, packageSize: string): number => {
    // Простая цена для всех упаковок, пока что используем базовую цену
    const basePrice = parseFloat(product.price) || 0;
    switch (packageSize) {
      case '50g':
        return basePrice;
      case '100g':
        return basePrice * 1.8;
      case '500g':
        return basePrice * 8;
      case '1kg':
        return basePrice * 15;
      default:
        return basePrice;
    }
  };

  const cartItemsCount = cartItems.reduce((count, item) => count + item.quantity, 0);
  const total = calculateTotal();

  const handleOrderSubmit = () => {
    clearCart();
    setIsOpen(false);
    setOrderModalOpen(false);
  };

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="sm" className="relative">
            <ShoppingCart className="h-4 w-4" />
            {cartItemsCount > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
              >
                {cartItemsCount}
              </Badge>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle>
              {t('cart')}
            </SheetTitle>
            <SheetDescription>
              {t('review_items')}
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6">
            {isLoading ? (
              <div className="text-center py-4">
                {t('loading')}
              </div>
            ) : cartItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {t('cart_empty')}
              </div>
            ) : (
              <div className="space-y-4">
                {cartItems.map((item) => {
                  if (!item.product) return null;
                  
                  const translation = item.product.translations?.find(t => t.language === language) || 
                                     item.product.translations?.[0];
                  const productName = translation?.name || item.product.slug;

                  const price = getPriceForPackage(item.product, item.packageSize);

                  return (
                    <Card key={item.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-4">
                          {item.product.imageUrl && (
                            <img
                              src={item.product.imageUrl}
                              alt={productName}
                              className="w-16 h-16 rounded-md object-cover"
                            />
                          )}
                          <div className="flex-1">
                            <h4 className="font-medium">{productName}</h4>
                            <p className="text-sm text-muted-foreground">
                              {t('package')}: {item.packageSize}
                            </p>
                            <p className="text-sm font-medium">
                              {price} ₴ × {item.quantity} = {(price * item.quantity).toFixed(2)} ₴
                            </p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <Input
                              type="number"
                              min="0"
                              value={item.quantity}
                              onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 0)}
                              className="w-16 h-8 text-center"
                            />
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => removeItem(item.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}

                <Separator />

                <div className="space-y-4">
                  <div className="flex justify-between items-center text-lg font-semibold">
                    <span>
                      {t('total')}:
                    </span>
                    <span>{total.toFixed(2)} ₴</span>
                  </div>

                  <div className="space-y-2">
                    <Button
                      onClick={() => setOrderModalOpen(true)}
                      className="w-full"
                      disabled={cartItems.length === 0}
                    >
                      {t('checkout')}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={clearCart}
                      className="w-full"
                      disabled={cartItems.length === 0}
                    >
                      {t('clear_cart')}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {orderModalOpen && (
        <OrderModal
          open={orderModalOpen}
          onOpenChange={setOrderModalOpen}
          cartItems={cartItems}
          onSubmit={handleOrderSubmit}
          language={language}
        />
      )}
    </>
  );
}