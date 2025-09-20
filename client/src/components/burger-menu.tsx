import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { X } from 'lucide-react';
import type { Category, CategoryTranslation } from "@shared/schema";

type CategoryWithTranslations = Category & { 
  translations: CategoryTranslation[];
};

interface BurgerMenuProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export function BurgerMenu({ isOpen, setIsOpen }: BurgerMenuProps) {
  const [, navigate] = useLocation();
  
  // Update burger button animation based on state
  useEffect(() => {
    const burgerBtn = document.querySelector('.burger-menu-btn');
    const lines = burgerBtn?.querySelectorAll('.burger-line');
    
    if (lines) {
      if (isOpen) {
        lines[0].classList.add('rotate-45', 'top-2');
        lines[0].classList.remove('top-1');
        lines[1].classList.add('opacity-0');
        lines[2].classList.add('-rotate-45', 'top-2');
        lines[2].classList.remove('top-3');
      } else {
        lines[0].classList.remove('rotate-45', 'top-2');
        lines[0].classList.add('top-1');
        lines[1].classList.remove('opacity-0');
        lines[2].classList.remove('-rotate-45', 'top-2');
        lines[2].classList.add('top-3');
      }
    }
  }, [isOpen]);

  const { data: categories = [] } = useQuery<CategoryWithTranslations[]>({
    queryKey: ['/api/categories'],
  });

  // Prevent body scroll when menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  return (
    <>


      {/* Overlay */}
      <div
        className={`fixed top-16 left-0 right-0 bottom-0 bg-black/50 backdrop-blur-sm z-30 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsOpen(false)}
      />

      {/* Slide-out Menu */}
      <div
        className={`burger-slide-menu fixed top-16 right-0 h-[calc(100vh-4rem)] w-80 bg-white shadow-2xl z-40 transform transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-4 sm:p-6 h-full overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6 sm:mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800">Категорії</h2>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 sm:p-2 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Закрити меню"
            >
              <X size={18} className="sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Categories */}
          <div className="space-y-2 sm:space-y-3">
            {categories.map((category, index) => (
              <div
                key={category.id}
                className={`category-item opacity-0 transform translate-x-4 ${
                  isOpen ? 'animate-slide-in' : ''
                }`}
                style={{ 
                  animationDelay: `${index * 100}ms`,
                  animationFillMode: 'forwards'
                }}
              >
                <button
                  onClick={() => {
                    navigate(`/category/${category.slug}`);
                    setIsOpen(false);
                  }}
                  className="w-full text-left p-3 sm:p-4 rounded-lg bg-gradient-to-r from-orange-50 to-red-50 hover:from-orange-100 hover:to-red-100 transition-all duration-200 border border-orange-100 hover:border-orange-200 group"
                >
                  <h3 className="text-sm sm:text-base font-semibold text-gray-800 group-hover:text-orange-600 transition-colors">
                    {category.translations?.find((t: any) => t.language === 'uk')?.name || 
                     category.translations?.find((t: any) => t.language === 'ru')?.name || 
                     category.translations?.find((t: any) => t.language === 'en')?.name || 
                     category.slug}
                  </h3>
                  {category.translations?.find((t: any) => t.language === 'uk')?.description && (
                    <p className="text-xs sm:text-sm text-gray-600 mt-1 group-hover:text-gray-700">
                      {category.translations.find((t: any) => t.language === 'uk')?.description}
                    </p>
                  )}
                </button>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="mt-auto pt-6 sm:pt-8 border-t border-gray-200">
            <p className="text-center text-xs sm:text-sm text-gray-500">
              Dream - Декоративні чіпси та прикраси
            </p>
          </div>
        </div>
      </div>
    </>
  );
}