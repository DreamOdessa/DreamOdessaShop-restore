import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { AuthModal } from "@/components/auth-modal";
import { OrderModal } from "@/components/order-modal";
import { BurgerMenu } from "@/components/burger-menu";
import { ProductCard } from "@/components/product-card";
import { useLanguage } from "@/components/language-provider";
import { Skeleton } from "@/components/ui/skeleton";

export default function Category() {
  const { slug } = useParams<{ slug: string }>();
  const [, navigate] = useLocation();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [favoritesModalOpen, setFavoritesModalOpen] = useState(false);
  const [burgerMenuOpen, setBurgerMenuOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>();
  const [searchQuery, setSearchQuery] = useState("");
  const { language, t } = useLanguage();

  const { data: category, isLoading: categoryLoading } = useQuery({
    queryKey: ["/api/categories", slug, { lang: language }],
    queryFn: async () => {
      const response = await fetch(`/api/categories/${slug}?lang=${language}`);
      if (!response.ok) {
        throw new Error("Category not found");
      }
      return response.json();
    },
  });

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ["/api/products", { categoryId: category?.id, lang: language, search: searchQuery }],
    enabled: !!category?.id,
  });

  const handleOrderClick = (productId: string, availablePackages?: string[], quantity?: number) => {
    setSelectedProductId(productId);
    setOrderModalOpen(true);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  if (categoryLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <BurgerMenu isOpen={burgerMenuOpen} setIsOpen={setBurgerMenuOpen} />
        <Navbar 
          onAuthOpen={() => setAuthModalOpen(true)}
          onFavoritesOpen={() => setFavoritesModalOpen(true)}
          onMenuToggle={() => setBurgerMenuOpen(!burgerMenuOpen)}
        />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-8 w-32 mb-8" />
          <Skeleton className="h-12 w-3/4 mb-4" />
          <Skeleton className="h-6 w-1/2 mb-8" />
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm">
                <Skeleton className="w-full h-48 rounded-t-xl" />
                <div className="p-4 space-y-2">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <div className="flex justify-between items-center pt-2">
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-9 w-20" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        <Footer />
      </div>
    );
  }

  if (!category) {
    return (
      <div className="min-h-screen bg-gray-50">
        <BurgerMenu isOpen={burgerMenuOpen} setIsOpen={setBurgerMenuOpen} />
        <Navbar 
          onAuthOpen={() => setAuthModalOpen(true)}
          onFavoritesOpen={() => setFavoritesModalOpen(true)}
          onMenuToggle={() => setBurgerMenuOpen(!burgerMenuOpen)}
        />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center">
          <h1 className="text-2xl font-bold text-primary mb-4">Category Not Found</h1>
          <Button onClick={() => navigate('/')}>
            Go Back Home
          </Button>
        </div>
        
        <Footer />
      </div>
    );
  }

  const translation = category.translations?.find((t: any) => t.language === language) || 
                     category.translations?.[0];
  const products = productsData && Array.isArray((productsData as any).products) ? (productsData as any).products : [];

  return (
    <div className="min-h-screen bg-gray-50">
      <BurgerMenu isOpen={burgerMenuOpen} setIsOpen={setBurgerMenuOpen} />
      <Navbar 
        onAuthOpen={() => setAuthModalOpen(true)}
        onFavoritesOpen={() => setFavoritesModalOpen(true)}
        onMenuToggle={() => setBurgerMenuOpen(!burgerMenuOpen)}
      />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Vertical Back Button */}
        <button
          onClick={() => navigate('/')}
          className="fixed left-0 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/40 backdrop-blur-sm transition-all duration-300 z-50 h-20 w-12 flex items-center justify-center rounded-r-2xl group"
        >
          <svg 
            className="w-6 h-6 text-white group-hover:scale-110 transition-transform duration-200" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Category Header */}
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold text-primary mb-4">
            {translation?.name || "Category"}
          </h1>
          {translation?.description && (
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {translation.description}
            </p>
          )}
        </div>

        {/* Search */}
        <div className="mb-8 max-w-md mx-auto">
          <form onSubmit={handleSearch} className="relative">
            <Input
              type="search"
              placeholder={t('search_placeholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          </form>
        </div>

        {/* Products Grid */}
        {productsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm">
                <Skeleton className="w-full h-48 rounded-t-xl" />
                <div className="p-4 space-y-2">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <div className="flex justify-between items-center pt-2">
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-9 w-20" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product: any) => (
              <ProductCard
                key={product.id}
                product={product}
                onOrderClick={handleOrderClick}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-xl text-gray-500">No products found in this category</p>
          </div>
        )}
      </div>

      <Footer />

      <AuthModal 
        open={authModalOpen} 
        onOpenChange={setAuthModalOpen} 
      />

      <OrderModal
        open={orderModalOpen}
        onOpenChange={setOrderModalOpen}
        productId={selectedProductId}
      />
    </div>
  );
}
