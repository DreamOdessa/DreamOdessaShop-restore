import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { getCachedImageUrl } from "@/utils/cache-buster";
import { Search, Heart, User, Menu, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { Cart } from "./cart";

interface NavbarProps {
  onAuthOpen: () => void;
  onFavoritesOpen: () => void;
  onMenuToggle?: () => void;
}

export function Navbar({ onAuthOpen, onFavoritesOpen, onMenuToggle }: NavbarProps) {
  const [location, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [scrollY, setScrollY] = useState(0);
  const { user, logoutMutation } = useAuth();
  const isAuthenticated = !!user;
  const { language, setLanguage, t } = useLanguage();

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const { data: likedProducts } = useQuery({
    queryKey: ["/api/users/liked-products", { lang: language }],
    enabled: isAuthenticated,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang as any);
  };

  return (
    <nav className="backdrop-blur-md sticky top-0 z-50 bg-gradient-to-b from-white/90 via-white/60 to-transparent border-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/">
              <div className="flex items-center space-x-2 cursor-pointer">
                <img 
                  src={getCachedImageUrl("/attached_assets/IMG_4235_1755060142467.png")}
                  alt="Dream Logo" 
                  className="h-8 w-auto"
                />
                <span className="text-xl font-bold text-primary hidden sm:block">
                  Dream
                </span>
              </div>
            </Link>
            <span className="ml-2 text-sm text-gray-500 hidden md:block">
              Decorative Delights
            </span>
          </div>

          {/* Search Bar */}
          <div className="hidden md:flex flex-1 max-w-md mx-8">
            <form onSubmit={handleSearch} className="relative w-full">
              <Input
                type="search"
                placeholder={t('search_placeholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary focus:border-transparent"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            </form>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-4">
            {/* Language Switcher */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="flex items-center space-x-1">
                  <span className="uppercase">{language}</span>
                  <ChevronDown className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => handleLanguageChange('en')}>
                  EN
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleLanguageChange('ru')}>
                  RU
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleLanguageChange('ua')}>
                  UA
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Cart */}
            <Cart language={language} />

            {/* Favorites */}
            <Button
              variant="ghost"
              size="sm"
              onClick={onFavoritesOpen}
              className="relative text-gray-700 hover:text-accent"
            >
              <Heart className="h-5 w-5" />
              {Array.isArray(likedProducts) && likedProducts.length > 0 && (
                <Badge 
                  variant="destructive" 
                  className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
                >
                  {likedProducts.length}
                </Badge>
              )}
            </Button>

            {/* Burger Menu Button */}
            <button
              onClick={onMenuToggle}
              className="burger-menu-btn w-8 h-8 sm:w-10 sm:h-10 rounded-full hover:bg-orange-50 transition-all duration-300 flex items-center justify-center"
              aria-label="Меню категорій"
            >
              <div className="burger-lines relative w-4 h-4 sm:w-5 sm:h-5">
                <span className="burger-line absolute left-0 w-4 sm:w-5 h-0.5 bg-orange-600 transition-all duration-300 top-1"></span>
                <span className="burger-line absolute left-0 w-4 sm:w-5 h-0.5 bg-orange-600 transition-all duration-300 top-2"></span>
                <span className="burger-line absolute left-0 w-4 sm:w-5 h-0.5 bg-orange-600 transition-all duration-300 top-3"></span>
              </div>
            </button>

            {/* User Menu */}
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <User className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem>
                    <Link href="/profile" className="w-full">
                      Профіль
                    </Link>
                  </DropdownMenuItem>
                  {(user as any)?.role === 'admin' && (
                    <DropdownMenuItem>
                      <Link href="/admin" className="w-full">
                        {t('admin_panel') || 'Адмін панель'}
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => logoutMutation.mutate()}>
                    {t('logout') || 'Вийти'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="ghost" size="sm" onClick={onAuthOpen}>
                <User className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search */}
      <div className="md:hidden px-4 pb-4">
        <form onSubmit={handleSearch} className="relative">
          <Input
            type="search"
            placeholder={t('search_placeholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary focus:border-transparent"
          />
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
        </form>
      </div>
    </nav>
  );
}
