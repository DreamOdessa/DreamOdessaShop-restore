import { useLanguage } from "./language-provider";
import { useEffect, useState } from "react";

export function MissionSection() {
  const { t } = useLanguage();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    const section = document.getElementById('mission-section');
    if (section) {
      observer.observe(section);
    }

    return () => {
      if (section) {
        observer.unobserve(section);
      }
    };
  }, []);

  return (
    <section id="mission-section" className="py-20 bg-white relative -mt-20 pt-40 rounded-t-[3rem] shadow-2xl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          {/* Mission title */}
          <div className={`mb-16 ${isVisible ? 'animate-fade-in-up' : 'opacity-0'}`}>
            <h2 className="text-5xl md:text-6xl font-black text-primary mb-6 tracking-tight">
              МИССИЯ
            </h2>
            <div className="w-24 h-1 bg-secondary mx-auto rounded-full"></div>
          </div>

          {/* Mission content */}
          <div className={`grid lg:grid-cols-2 gap-16 items-center ${isVisible ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '0.2s' }}>
            {/* Text content */}
            <div className="text-left space-y-6">
              <div className="flex items-start space-x-4">
                <div className="w-2 h-2 bg-secondary rounded-full mt-3 flex-shrink-0"></div>
                <p className="text-lg md:text-xl text-gray-700 leading-relaxed">
                  Мы создаём натуральные декоративные элементы для коктейлей и блюд, 
                  вдохновлённые современной жизнью и нашим культурным кодом.
                </p>
              </div>
              
              <div className="flex items-start space-x-4">
                <div className="w-2 h-2 bg-secondary rounded-full mt-3 flex-shrink-0"></div>
                <p className="text-lg md:text-xl text-gray-700 leading-relaxed">
                  Наши продукты проявляются в простых, но значимых моментах: 
                  в семейных праздниках, в любимых ресторанах, в искусстве кулинарии.
                </p>
              </div>
              
              <div className="flex items-start space-x-4">
                <div className="w-2 h-2 bg-secondary rounded-full mt-3 flex-shrink-0"></div>
                <p className="text-lg md:text-xl text-gray-700 leading-relaxed">
                  Нам важно, чтобы наши декоративные чипсы были не просто украшением, 
                  а частью лайфстайла: лёгкого, осмысленного, современного.
                </p>
              </div>
            </div>

            {/* Visual elements */}
            <div className="relative">
              <div className="grid grid-cols-2 gap-6">
                <div className={`space-y-6 ${isVisible ? 'animate-fade-in-left' : 'opacity-0'}`} style={{ animationDelay: '0.4s' }}>
                  <div className="bg-white rounded-3xl p-8 shadow-lg card-hover">
                    <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mb-4">
                      <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-primary mb-2">Качество</h3>
                    <p className="text-sm text-gray-600">Натуральные ингредиенты без консервантов</p>
                  </div>
                  
                  <div className="bg-white rounded-3xl p-8 shadow-lg card-hover">
                    <div className="w-16 h-16 bg-secondary rounded-2xl flex items-center justify-center mb-4">
                      <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-primary mb-2">Вкус</h3>
                    <p className="text-sm text-gray-600">Уникальные сочетания для незабываемых впечатлений</p>
                  </div>
                </div>

                <div className={`space-y-6 mt-12 ${isVisible ? 'animate-fade-in-right' : 'opacity-0'}`} style={{ animationDelay: '0.6s' }}>
                  <div className="bg-white rounded-3xl p-8 shadow-lg card-hover">
                    <div className="w-16 h-16 bg-accent rounded-2xl flex items-center justify-center mb-4">
                      <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-primary mb-2">Стиль</h3>
                    <p className="text-sm text-gray-600">Современный дизайн для современной кухни</p>
                  </div>
                  
                  <div className="bg-white rounded-3xl p-8 shadow-lg card-hover">
                    <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mb-4">
                      <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-primary mb-2">Культура</h3>
                    <p className="text-sm text-gray-600">Традиции и инновации в каждом продукте</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}