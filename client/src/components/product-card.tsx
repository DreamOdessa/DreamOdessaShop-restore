import { useState } from "react";
import { Heart, ShoppingCart, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/components/language-provider";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useLocation } from "wouter";

interface ProductCardProps {
  product: any;
  onOrderClick: (productId: string, availablePackages?: string[], quantity?: number) => void;
}

export function ProductCard({ product, onOrderClick }: ProductCardProps) {
  const { language, t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [selectedPackage, setSelectedPackage] = useState("50g");
  const [quantity, setQuantity] = useState(1);
  const [isHovered, setIsHovered] = useState(false);

  const translation = product.translations?.find((t: any) => t.language === language) || 
                     product.translations?.[0];

  const { data: likedProducts } = useQuery({
    queryKey: ["/api/users/liked-products", { lang: language }],
    enabled: isAuthenticated,
  });

  const isLiked = Array.isArray(likedProducts) && likedProducts.some((p: any) => p.id === product.id) || false;

  const likeMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/products/${product.id}/like`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/liked-products"] });
      toast({
        title: isLiked ? t('remove_from_favorites') : t('add_to_favorites'),
        description: isLiked ? "Product removed from favorites" : "Product added to favorites",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: t('error'),
        description: "Failed to update favorites",
        variant: "destructive",
      });
    },
  });

  const addToCartMutation = useMutation({
    mutationFn: async ({ productId, packageSize, quantity }: { productId: string; packageSize: string; quantity: number }) => {
      return await apiRequest("POST", "/api/cart", {
        productId,
        packageSize,
        quantity,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: t('add_to_cart'),
        description: `${quantity} ${t('package')} (${selectedPackage}) добавлено в корзину`,
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: t('error'),
        description: "Failed to add to cart",
        variant: "destructive",
      });
    },
  });

  const handleLikeClick = () => {
    if (!isAuthenticated) {
      toast({
        title: "Login Required",
        description: "Please login to add products to favorites",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
    likeMutation.mutate();
  };

  const handleBuyNow = () => {
    if (!isAuthenticated) {
      toast({
        title: "Требуется вход",
        description: "Войдите в систему для совершения покупки",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
    // Прямая покупка с выбранными параметрами
    onOrderClick(product.id, [selectedPackage], quantity);
  };

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast({
        title: "Login Required",
        description: "Please login to add products to cart",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
    addToCartMutation.mutate({ 
      productId: product.id, 
      packageSize: selectedPackage, 
      quantity 
    });
  };

  const getPackagePrice = (packageSize: string): number => {
    const basePrice = parseFloat(product.price) || 0;
    const basePriceFor = product.basePriceFor || "100g"; // Default to 100g if not specified
    
    // Convert both to grams for calculation
    const getGrams = (size: string): number => {
      if (size.includes("kg")) return parseFloat(size) * 1000;
      return parseFloat(size);
    };
    
    const baseGrams = getGrams(basePriceFor);
    const targetGrams = getGrams(packageSize);
    
    return (basePrice * targetGrams) / baseGrams;
  };

  const currentPrice = getPackagePrice(selectedPackage);

  return (
    <div 
      className="card-hover bg-white rounded-3xl shadow-lg overflow-hidden group border border-gray-100"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={isHovered && product.imageUrl2 ? product.imageUrl2 : (product.imageUrl || "/api/placeholder/400/300")}
          alt={translation?.name || "Product"}
          className="w-full h-full object-cover transition-all duration-500 group-hover:scale-110"

        />
        
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLikeClick}
          disabled={likeMutation.isPending}
          className="absolute top-4 right-4 w-10 h-10 bg-white/90 hover:bg-white rounded-full p-0 flex items-center justify-center transition-all duration-300 hover:scale-110"
        >
          <Heart 
            className={`h-5 w-5 transition-colors ${
              isLiked ? 'fill-accent text-accent' : 'text-gray-600 hover:text-accent'
            }`}
          />
        </Button>



        {/* Price badge */}
        <div className="absolute bottom-4 left-4 bg-white/95 rounded-full px-4 py-2 backdrop-blur-sm">
          <span className="text-sm font-bold text-primary">
            ₴{(currentPrice * quantity).toFixed(2)}
          </span>
        </div>
      </div>

      <div className="p-4">
        <h3 className="font-bold text-lg text-primary mb-2 leading-tight">
          {translation?.name || "Product"}
        </h3>
        <p className="text-xs text-gray-600 mb-3 leading-relaxed line-clamp-2">
          {translation?.shortDescription || translation?.description || ""}
        </p>
        
        {/* Package Selection - Small compact cells */}
        <div className="space-y-2 mb-3">
          <label className="text-xs font-medium text-gray-700 block">
            {t('package')}:
          </label>
          <div className="flex gap-1 flex-wrap">
            {(product.availablePackages || ["50g", "100g", "500g", "1kg"]).map((pkg: string) => (
              <button
                key={pkg}
                onClick={() => setSelectedPackage(pkg)}
                className={`px-2 py-1 rounded-md border text-xs font-medium transition-all duration-200 ${
                  selectedPackage === pkg
                    ? 'border-primary bg-primary text-white'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-primary'
                }`}
              >
                {pkg}
              </button>
            ))}
          </div>
        </div>

        {/* Quantity Selection */}
        <div className="mb-3">
          <label className="text-xs font-medium text-gray-700 mb-1 block">
            {t('quantity')}:
          </label>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
              className="h-8 w-8 p-0"
            >
              <Minus className="h-3 w-3" />
            </Button>
            <span className="font-medium w-8 text-center text-sm">{quantity}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setQuantity(quantity + 1)}
              disabled={quantity >= 10}
              className="h-8 w-8 p-0"
            >
              <Plus className="h-3 w-3" />
            </Button>
          </div>
        </div>
        
        <div className="flex items-center justify-between mb-3">
          <span className="text-lg font-bold text-primary">
            ₴{(currentPrice * quantity).toFixed(2)}
          </span>
          <span className="text-xs text-gray-500">
            ₴{currentPrice} за {selectedPackage}
          </span>
        </div>

        <div className="space-y-2">
          <Button
            onClick={handleAddToCart}
            disabled={addToCartMutation.isPending}
            className="btn-modern w-full bg-primary hover:bg-primary/90 text-white py-2 rounded-full font-medium flex items-center justify-center gap-2 text-sm"
          >
            <ShoppingCart className="h-4 w-4" />
            {addToCartMutation.isPending ? t('loading') : t('add_to_cart')}
          </Button>
          
          <Button
            onClick={handleBuyNow}
            variant="outline"
            className="w-full py-2 rounded-full font-medium border-2 border-secondary text-secondary hover:bg-secondary hover:text-white transition-colors text-sm"
          >
            Купить сейчас
          </Button>
        </div>
        
        <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
          <span>{product.likesCount} лайків</span>
          <span className="text-secondary font-semibold">натуральний</span>
        </div>
      </div>
    </div>
  );
}
