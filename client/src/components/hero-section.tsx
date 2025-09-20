import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/language-provider";
import { useEffect, useState } from "react";
import { getCachedImageUrl } from "@/utils/cache-buster";

interface HeroSectionProps {
  onShopNow: () => void;
}

export function HeroSection({ onShopNow }: HeroSectionProps) {
  const { t } = useLanguage();
  const [isVisible, setIsVisible] = useState(false);
  const [isMobile, setIsMobile] = useState(false);







  useEffect(() => {
    setIsVisible(true);
    
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    // Simple mobile parallax with scroll
    let ticking = false;
    const updateParallax = () => {
      if (window.innerWidth <= 768) {
        const scrolled = window.pageYOffset;
        const parallaxElement = document.querySelector('.hero-parallax-bg::before') as HTMLElement;
        const section = document.querySelector('.hero-parallax-bg') as HTMLElement;
        
        if (section) {
          const speed = scrolled * 0.3;
          section.style.setProperty('--parallax-offset', `${speed}px`);
        }
      }
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking && window.innerWidth <= 768) {
        requestAnimationFrame(updateParallax);
        ticking = true;
      }
    };

    if (isMobile) {
      window.addEventListener('scroll', handleScroll, { passive: true });
    }
    
    return () => {
      window.removeEventListener('resize', checkMobile);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [isMobile]);

  return (
    <section className="hero-parallax-bg relative flex items-center justify-center overflow-hidden" style={{ minHeight: isMobile ? '70vh' : '85vh' }}>

      {/* Additional decorative elements */}
      <div className="absolute inset-0 overflow-hidden z-[15]">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-secondary/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl"></div>
      </div>
      
      <div className="relative z-30 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pt-4">
        <div className="text-center">
          {/* Logo */}
          <div className={`mb-8 ${isVisible ? 'animate-scale-in' : 'opacity-0'}`}>
            <img 
              src={getCachedImageUrl("/attached_assets/лого_1755062314440.png")}
              alt="Dream Logo" 
              className="h-20 sm:h-24 md:h-32 lg:h-40 xl:h-48 w-auto mx-auto drop-shadow-xl"
            />
          </div>

          {/* Main heading */}
          <div className={`mb-6 ${isVisible ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '0.2s' }}>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl xl:text-8xl font-black tracking-tight text-primary mb-4 drop-shadow-lg">
              натуральные
            </h1>
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-6xl xl:text-7xl font-light text-secondary drop-shadow-md">
              Декоративные чипсы
            </h2>
          </div>

          {/* Subtitle */}
          <div className={`mb-12 ${isVisible ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '0.4s' }}>
            <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-gray-800 max-w-3xl mx-auto font-light leading-relaxed drop-shadow-sm bg-white/20 backdrop-blur-sm px-4 sm:px-6 md:px-8 py-3 md:py-4 rounded-2xl">
              Бренд натуральних декоративних елементів для коктейлів та страв, 
              натхненний сучасною культурою
            </p>
          </div>

          {/* Call to action */}
          <div className={`${isVisible ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '0.6s' }}>
            <Button
              onClick={onShopNow}
              className="btn-modern bg-primary hover:bg-primary/90 text-white px-6 sm:px-8 md:px-12 py-3 md:py-4 text-base md:text-lg rounded-full font-medium"
            >
              перейти к товарам
            </Button>
          </div>

          {/* Features list */}
          <div className={`mt-16 flex flex-col md:flex-row justify-center items-center space-y-4 md:space-y-0 md:space-x-12 ${isVisible ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '0.8s' }}>
            <div className="flex items-center space-x-2 text-gray-600">
              <div className="w-2 h-2 bg-secondary rounded-full"></div>
              <span className="text-sm font-medium">Без добавленного сахара</span>
            </div>
            <div className="flex items-center space-x-2 text-gray-600">
              <div className="w-2 h-2 bg-secondary rounded-full"></div>
              <span className="text-sm font-medium">Без красителей</span>
            </div>
            <div className="flex items-center space-x-2 text-gray-600">
              <div className="w-2 h-2 bg-secondary rounded-full"></div>
              <span className="text-sm font-medium">Без консервантов</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
