import { useQuery } from "@tanstack/react-query";
import { ProductCard } from "./product-card";
import { useLanguage } from "./language-provider";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

interface Product {
  id: string;
  slug: string;
  price: string;
  imageUrl?: string;
  availablePackages: string[];
  categoryId: string;
  likesCount: number;
}

interface ProductsGalleryProps {
  categoryId?: string;
  featured?: boolean;
  title: string;
  onOrderClick: (productId: string, availablePackages?: string[]) => void;
}

export function ProductsGallery({ categoryId, featured, title, onOrderClick }: ProductsGalleryProps) {
  const { language } = useLanguage();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [isVisible, setIsVisible] = useState(false);

  const { data: productsData, isLoading, refetch } = useQuery({
    queryKey: ["/api/products", { categoryId, featured, language, _t: Date.now() }],
    staleTime: 0, // Force fresh data for debugging
    gcTime: 0, // Don't cache for debugging (v5 syntax)
  });

  // Force refetch on mount for featured products
  useEffect(() => {
    if (featured) {
      refetch();
    }
  }, [featured, refetch]);

  const products = (productsData as any)?.products || [];

  // Debug logging
  console.log('ProductsGallery Debug:', {
    featured,
    categoryId,
    language,
    queryKey: ["/api/products", { categoryId, featured, language }],
    productsData,
    products,
    productsLength: products.length,
    isLoading
  });

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    const currentRef = scrollRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, []);

  const updateScrollButtons = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 1);
    }
  };

  const scrollTo = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = 320; // Width of one card + gap
      const newScrollLeft = direction === 'left' 
        ? scrollRef.current.scrollLeft - scrollAmount
        : scrollRef.current.scrollLeft + scrollAmount;
      
      scrollRef.current.scrollTo({
        left: newScrollLeft,
        behavior: 'smooth'
      });
    }
  };

  if (isLoading) {
    return (
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-48 mb-8"></div>
            <div className="flex space-x-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="w-80 h-96 bg-gray-200 rounded-3xl"></div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="py-20 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className={`text-center mb-12 ${isVisible ? 'animate-fade-in-up' : 'opacity-0'}`}>
          <h2 className="text-4xl md:text-5xl font-black text-primary mb-4">
            {title}
          </h2>
          <div className="w-24 h-1 bg-secondary mx-auto rounded-full"></div>
        </div>

        {/* Gallery with scroll controls */}
        <div className="relative">
          {/* Left scroll button */}
          <Button
            onClick={() => scrollTo('left')}
            disabled={!canScrollLeft}
            variant="ghost"
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-white/90 hover:bg-white shadow-lg disabled:opacity-0 transition-all duration-300"
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>

          {/* Right scroll button */}
          <Button
            onClick={() => scrollTo('right')}
            disabled={!canScrollRight}
            variant="ghost"
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-white/90 hover:bg-white shadow-lg disabled:opacity-0 transition-all duration-300"
          >
            <ChevronRight className="h-6 w-6" />
          </Button>

          {/* Products scroll container */}
          <div
            ref={scrollRef}
            onScroll={updateScrollButtons}
            className="flex space-x-6 overflow-x-auto hide-scrollbar scroll-smooth px-2 py-4"
          >
            {products.map((product: Product, index: number) => (
              <div
                key={product.id}
                className={`flex-none w-80 ${isVisible ? 'animate-fade-in-up' : 'opacity-0'}`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <ProductCard 
                  product={product} 
                  onOrderClick={onOrderClick}
                />
              </div>
            ))}
          </div>
        </div>

        {/* View all products link */}
        <div className={`text-center mt-12 ${isVisible ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '0.8s' }}>
          <Button
            variant="outline"
            className="btn-modern px-8 py-3 rounded-full font-semibold border-2 border-primary text-primary hover:bg-primary hover:text-white"
          >
            посмотреть все товары
          </Button>
        </div>
      </div>
    </section>
  );
}