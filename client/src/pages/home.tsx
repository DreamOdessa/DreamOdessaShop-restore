import { useState, useEffect } from "react";
import { getCachedImageUrl } from "@/utils/cache-buster";
import { Navbar } from "@/components/navbar";
import { HeroSection } from "@/components/hero-section";
import { CategoriesGrid } from "@/components/categories-grid";
import { ProductsGallery } from "@/components/products-gallery";
import { MissionSection } from "@/components/mission-section";
import { Newsletter } from "@/components/newsletter";
import { Footer } from "@/components/footer";
import { AuthModal } from "@/components/auth-modal";
import { OrderModal } from "@/components/order-modal";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/components/language-provider";
import { ProductCard } from "@/components/product-card";
import { BurgerMenu } from "@/components/burger-menu";

export default function Home() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [favoritesModalOpen, setFavoritesModalOpen] = useState(false);
  const [burgerMenuOpen, setBurgerMenuOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>();
  const [selectedProductPackages, setSelectedProductPackages] = useState<string[]>([]);
  const [scrollY, setScrollY] = useState(0);
  const { language, t } = useLanguage();

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const { data: likedProducts, isLoading: likesLoading } = useQuery({
    queryKey: ["/api/users/liked-products", { lang: language }],
  });

  const handleOrderClick = (productId: string, availablePackages?: string[]) => {
    setSelectedProductId(productId);
    setSelectedProductPackages(availablePackages || ['50г', '100г', '500г', '1кг']);
    setOrderModalOpen(true);
  };

  const handleShopNow = () => {
    // Scroll to products section
    document.querySelector('#featured-products')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen">
      <BurgerMenu isOpen={burgerMenuOpen} setIsOpen={setBurgerMenuOpen} />
      <Navbar 
        onAuthOpen={() => setAuthModalOpen(true)}
        onFavoritesOpen={() => setFavoritesModalOpen(true)}
        onMenuToggle={() => setBurgerMenuOpen(!burgerMenuOpen)}
      />
      
      <HeroSection onShopNow={handleShopNow} />
      
      {/* Mission Section */}
      <div className="relative z-10 bg-white/95 backdrop-blur-sm shadow-2xl rounded-t-3xl -mt-20">
        <MissionSection />
      </div>
      
      {/* Products Section */}
      <div className="relative z-10 shadow-xl overflow-hidden">
        {/* Background with parallax effect */}
        <div className="absolute z-0" style={{ top: '-600px', left: '0', right: '0', height: 'calc(100% + 1000px)' }}>
          <img 
            src={getCachedImageUrl("/attached_assets/photo_2025-08-13_08-52-43_1755064419719.jpg")}
            alt="Fruits background"
            className="w-full h-full object-cover will-change-transform"
            style={{
              transform: `translate3d(0, ${scrollY * 0.2}px, 0)`,
            }}
          />

        </div>
        
        <div id="featured-products" className="relative z-10">
          <ProductsGallery 
            title="рекомендуємо"
            featured={true}
            onOrderClick={handleOrderClick}
          />
        </div>
      </div>
      
      {/* Other sections */}
      <div className="relative z-10 bg-white">
        <CategoriesGrid />
        
        <Newsletter />
        
        <Footer />
      </div>

      <AuthModal 
        open={authModalOpen} 
        onOpenChange={setAuthModalOpen} 
      />

      <OrderModal
        open={orderModalOpen}
        onOpenChange={setOrderModalOpen}
        productId={selectedProductId}
        availablePackages={selectedProductPackages}
      />

      <Dialog open={favoritesModalOpen} onOpenChange={setFavoritesModalOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('favorites')}</DialogTitle>
          </DialogHeader>
          
          {likesLoading ? (
            <div className="text-center py-8">
              <p>{t('loading')}</p>
            </div>
          ) : Array.isArray(likedProducts) && likedProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 py-4">
              {likedProducts.map((product: any) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onOrderClick={handleOrderClick}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">No favorite products yet</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
