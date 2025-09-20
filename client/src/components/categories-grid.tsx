import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/components/language-provider";
import { useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState } from "react";
import type { Category, CategoryTranslation } from "@shared/schema";

type CategoryWithTranslations = Category & { 
  translations: CategoryTranslation[];
};

export function CategoriesGrid() {
  const { language, t } = useLanguage();
  const [, navigate] = useLocation();
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    align: 'start',
    loop: true,
    skipSnaps: false,
    dragFree: false 
  });
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const { data: categories, isLoading } = useQuery<CategoryWithTranslations[]>({
    queryKey: ["/api/categories", { lang: language }],
  });



  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);

    // Auto-scroll every 5 seconds when not being interacted with
    const autoScroll = setInterval(() => {
      if (emblaApi && emblaApi.canScrollNext()) {
        emblaApi.scrollNext();
      } else if (emblaApi) {
        emblaApi.scrollTo(0);
      }
    }, 5000);

    // Pause auto-scroll on hover/touch
    const stopAutoScroll = () => clearInterval(autoScroll);
    const startAutoScroll = () => {
      clearInterval(autoScroll);
      const newAutoScroll = setInterval(() => {
        if (emblaApi && emblaApi.canScrollNext()) {
          emblaApi.scrollNext();
        } else if (emblaApi) {
          emblaApi.scrollTo(0);
        }
      }, 5000);
      return newAutoScroll;
    };

    emblaApi.on('pointerDown', stopAutoScroll);

    return () => {
      clearInterval(autoScroll);
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
      emblaApi.off('pointerDown', stopAutoScroll);
    };
  }, [emblaApi, onSelect]);

  const handleCategoryClick = (slug: string) => {
    navigate(`/category/${slug}`);
  };

  if (isLoading) {
    return (
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Skeleton className="h-10 w-64 mx-auto mb-4" />
            <Skeleton className="h-6 w-96 mx-auto" />
          </div>
          <div className="relative">
            <div className="overflow-hidden">
              <div className="flex gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex-[0_0_300px]">
                    <Skeleton className="aspect-square rounded-xl w-full" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }



  return (
    <section className="py-16 bg-gray-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
            {t('shop_by_category')}
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            {t('category_subtitle')}
          </p>
        </div>

        <div className="relative">
          {/* Navigation Buttons */}
          <Button
            variant="outline"
            size="sm"
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full p-0 bg-white/90 hover:bg-white shadow-md"
            onClick={scrollPrev}
            disabled={!canScrollPrev}
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full p-0 bg-white/90 hover:bg-white shadow-md"
            onClick={scrollNext}
            disabled={!canScrollNext}
          >
            <ChevronRight className="h-5 w-5" />
          </Button>

          {/* Embla Carousel */}
          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex gap-6">
              {Array.isArray(categories) && categories.map((category: any) => {
                const translation = category.translations?.find((t: any) => t.language === language) || 
                                  category.translations?.[0];
                
                return (
                  <div
                    key={category.id}
                    className="flex-[0_0_300px] group cursor-pointer transform transition-all duration-300 hover:scale-105"
                    onClick={() => handleCategoryClick(category.slug)}
                  >
                    <div className="relative overflow-hidden rounded-xl bg-gray-100 aspect-square shadow-lg hover:shadow-xl transition-shadow duration-300">
                      <img
                        src={category.imageUrl || "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=800"}
                        alt={translation?.name || "Category"}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent group-hover:from-black/40 transition-colors duration-300"></div>
                      <div className="absolute bottom-4 left-4 text-white">
                        <h3 className="text-xl font-semibold mb-1 drop-shadow-lg">
                          {translation?.name || "Category"}
                        </h3>
                        <p className="text-sm opacity-90 drop-shadow-md">
                          24 {t('products_count')}
                        </p>
                      </div>
                      
                      {/* Hover overlay */}
                      <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/10 transition-colors duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <div className="bg-white/90 text-primary px-4 py-2 rounded-lg font-medium transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                          {t('view_category')}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
