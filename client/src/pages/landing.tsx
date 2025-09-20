import { useState } from "react";
import { Navbar } from "@/components/navbar";
import { HeroSection } from "@/components/hero-section";
import { CategoriesGrid } from "@/components/categories-grid";
import CategoriesGallery from "@/components/categories-gallery";
import { FeaturedProducts } from "@/components/featured-products";
import { Newsletter } from "@/components/newsletter";
import { Footer } from "@/components/footer";
import { AuthModal } from "@/components/auth-modal";
import { OrderModal } from "@/components/order-modal";
import { BurgerMenu } from "@/components/burger-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/components/language-provider";
import { ProductCard } from "@/components/product-card";

export default function Landing() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [favoritesModalOpen, setFavoritesModalOpen] = useState(false);
  const [burgerMenuOpen, setBurgerMenuOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>();
  const { language, t } = useLanguage();

  const { data: likedProducts } = useQuery({
    queryKey: ["/api/users/liked-products", { lang: language }],
    enabled: false, // Not authenticated on landing page
  });

  const handleOrderClick = (productId: string) => {
    setSelectedProductId(productId);
    setOrderModalOpen(true);
  };

  const handleShopNow = () => {
    // Scroll to products section
    document.querySelector('#featured-products')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <BurgerMenu isOpen={burgerMenuOpen} setIsOpen={setBurgerMenuOpen} />
      <Navbar 
        onAuthOpen={() => setAuthModalOpen(true)}
        onFavoritesOpen={() => setFavoritesModalOpen(true)}
        onMenuToggle={() => setBurgerMenuOpen(!burgerMenuOpen)}
      />
      
      <HeroSection onShopNow={handleShopNow} />
      
      <CategoriesGallery />
      
      <div id="featured-products">
        <FeaturedProducts onOrderClick={handleOrderClick} />
      </div>
      
      <Newsletter />
      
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

      <Dialog open={favoritesModalOpen} onOpenChange={setFavoritesModalOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('favorites')}</DialogTitle>
          </DialogHeader>
          <div className="text-center py-8">
            <p className="text-gray-500">Please login to view your favorites</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
