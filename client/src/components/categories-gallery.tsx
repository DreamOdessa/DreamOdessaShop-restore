import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/components/language-provider";
import { Loader2 } from "lucide-react";
import { useRef, useEffect } from "react";
import { useLocation } from "wouter";
import type { Category, CategoryTranslation } from "@shared/schema";

type CategoryWithTranslations = Category & { 
  translations: CategoryTranslation[];
};

export default function CategoriesGallery() {
  const { language, t } = useLanguage();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [, navigate] = useLocation();

  const { data: categories, isLoading } = useQuery<CategoryWithTranslations[]>({
    queryKey: ['/api/categories'],
  });

  // Add wheel scroll and touch support for all devices
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (scrollContainerRef.current) {
        e.preventDefault();
        const scrollAmount = e.deltaY * 2;
        scrollContainerRef.current.scrollLeft += scrollAmount;
      }
    };

    // Touch scroll support
    let isDown = false;
    let startX: number;
    let scrollLeft: number;

    const handleMouseDown = (e: MouseEvent) => {
      isDown = true;
      startX = e.pageX - (scrollContainerRef.current?.offsetLeft || 0);
      scrollLeft = scrollContainerRef.current?.scrollLeft || 0;
    };

    const handleMouseLeave = () => {
      isDown = false;
    };

    const handleMouseUp = () => {
      isDown = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - (scrollContainerRef.current?.offsetLeft || 0);
      const walk = (x - startX) * 2;
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollLeft = scrollLeft - walk;
      }
    };

    // Touch events
    const handleTouchStart = (e: TouchEvent) => {
      startX = e.touches[0].pageX - (scrollContainerRef.current?.offsetLeft || 0);
      scrollLeft = scrollContainerRef.current?.scrollLeft || 0;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const x = e.touches[0].pageX - (scrollContainerRef.current?.offsetLeft || 0);
      const walk = (x - startX) * 2;
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollLeft = scrollLeft - walk;
      }
    };

    const container = scrollContainerRef.current;
    if (container) {
      // Mouse events
      container.addEventListener('wheel', handleWheel, { passive: false });
      container.addEventListener('mousedown', handleMouseDown);
      container.addEventListener('mouseleave', handleMouseLeave);
      container.addEventListener('mouseup', handleMouseUp);
      container.addEventListener('mousemove', handleMouseMove);
      
      // Touch events
      container.addEventListener('touchstart', handleTouchStart, { passive: true });
      container.addEventListener('touchmove', handleTouchMove, { passive: true });
      
      return () => {
        container.removeEventListener('wheel', handleWheel);
        container.removeEventListener('mousedown', handleMouseDown);
        container.removeEventListener('mouseleave', handleMouseLeave);
        container.removeEventListener('mouseup', handleMouseUp);
        container.removeEventListener('mousemove', handleMouseMove);
        container.removeEventListener('touchstart', handleTouchStart);
        container.removeEventListener('touchmove', handleTouchMove);
      };
    }
  }, []);

  const handleCategoryClick = (slug: string) => {
    navigate(`/category/${slug}`);
  };

  if (isLoading || !categories) {
    return (
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {t('categories')}
            </h2>
            <p className="text-lg text-gray-600">
              Оберіть категорію для перегляду товарів
            </p>
          </div>
          <div className="flex justify-center">
            <Loader2 className="h-12 w-12 animate-spin text-orange-500" />
          </div>
        </div>
      </section>
    );
  }

  const activeCategories = categories
    .filter(cat => cat.translations.length > 0)
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  // Duplicate categories for infinite scroll effect
  const duplicatedCategories = [...activeCategories, ...activeCategories];

  return (
    <section className="py-16 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            {t('categories')}
          </h2>
          <p className="text-lg text-gray-600">
            Оберіть категорію для перегляду товарів
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Прокрутіть мишкою або свайпніть, щоб переглянути всі категорії
          </p>
        </div>

        <div className="relative">
          {/* Animated carousel with touch scroll support */}
          <div 
            ref={scrollContainerRef}
            className="categories-carousel flex gap-8 overflow-x-auto scrollbar-hide pb-4"
            style={{
              scrollBehavior: 'smooth',
              WebkitOverflowScrolling: 'touch'
            }}
          >
            {duplicatedCategories.map((category, index) => {
              const translation = category.translations.find(t => t.language === language) || 
                                category.translations.find(t => t.name) || 
                                category.translations[0];
              
              return (
                <div 
                  key={`${category.id}-${index}`}
                  className="group relative flex-shrink-0 w-80 h-96 overflow-hidden rounded-2xl bg-white shadow-xl cursor-pointer transform transition-all duration-500 hover:scale-105 hover:shadow-2xl"
                  style={{
                    backgroundImage: `url(${category.imageUrl || '/api/placeholder/400/400'})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                  onClick={() => handleCategoryClick(category.slug)}
                >
                  {/* Gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  
                  {/* Content container that moves as one unit */}
                  <div className="absolute bottom-6 left-6 right-6 transform transition-all duration-500 ease-out group-hover:-translate-y-12">
                    {/* Title - always visible */}
                    <h3 className="text-2xl font-bold text-white mb-4">
                      {translation?.name || "Unnamed Category"}
                    </h3>
                    
                    {/* Description and button - hidden by default, appear on hover */}
                    <div className="opacity-0 max-h-0 overflow-hidden group-hover:opacity-100 group-hover:max-h-40 transition-all duration-500 ease-out">
                      {translation?.description && (
                        <p className="text-white/90 text-sm mb-4 leading-relaxed">
                          {translation.description}
                        </p>
                      )}
                      <button 
                        className="bg-secondary hover:bg-yellow-500 text-black px-8 py-3 rounded-lg font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCategoryClick(category.slug);
                        }}
                      >
                        Переглянути
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}