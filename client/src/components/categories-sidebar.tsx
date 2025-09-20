import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/components/language-provider";
import { useLocation } from "wouter";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import type { Category, CategoryTranslation } from "@shared/schema";

export function CategoriesSidebar() {
  const { language, t } = useLanguage();
  const [, navigate] = useLocation();
  const { data: categories, isLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories", { lang: language }],
  });

  const handleCategoryClick = (slug: string) => {
    navigate(`/category/${slug}`);
  };

  if (isLoading) {
    return (
      <ScrollArea className="h-full w-full max-h-[80vh]">
        <div className="flex flex-col gap-4 p-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded" />
          ))}
        </div>
      </ScrollArea>
    );
  }

  return (
    <ScrollArea className="h-full w-full max-h-[80vh]">
      <div className="flex flex-col gap-2 p-2">
        {Array.isArray(categories) && categories.map((category: any) => {
          const translation = category.translations?.find((t: any) => t.language === language) || category.translations?.[0];
          return (
            <button
              key={category.id}
              className="w-full text-left px-4 py-3 rounded-lg bg-white hover:bg-primary/10 transition-colors font-medium text-gray-900"
              onClick={() => handleCategoryClick(category.slug)}
            >
              {translation?.name || "Category"}
            </button>
          );
        })}
      </div>
    </ScrollArea>
  );
}
