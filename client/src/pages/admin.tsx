import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { AuthModal } from "@/components/auth-modal";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/components/language-provider";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Button
} from "@/components/ui/button";
import {
  Input
} from "@/components/ui/input";
import {
  Textarea
} from "@/components/ui/textarea";
import {
  Label
} from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Badge
} from "@/components/ui/badge";
import {
  Skeleton
} from "@/components/ui/skeleton";
import {
  Package,
  Tags,
  ShoppingCart,
  Users,
  Plus,
  Edit,
  Trash2,
  Globe,
  Upload,
  Heart
} from "lucide-react";
import { ObjectUploader } from "@/components/ObjectUploader";
import { SimpleFileUploader } from "@/components/SimpleFileUploader";

interface ProductFormData {
  categoryId: string;
  price: string;
  basePriceFor: string;
  imageUrl: string;
  imageUrl2: string;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  availablePackages: string[];
  translations: {
    language: string;
    name: string;
    description: string;
    shortDescription: string;
    seoTitle: string;
    seoDescription: string;
  }[];
}

interface CategoryFormData {
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
  translations: {
    language: string;
    name: string;
    description: string;
    seoTitle: string;
    seoDescription: string;
  }[];
}

export default function Admin() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { language, t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [favoritesModalOpen, setFavoritesModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("products");
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [editingCategory, setEditingCategory] = useState<any>(null);

  // Form states
  const [productForm, setProductForm] = useState<ProductFormData>({
    categoryId: "",
    price: "",
    basePriceFor: "100g",
    imageUrl: "",
    imageUrl2: "",
    isActive: true,
    isFeatured: false,
    sortOrder: 0,
    availablePackages: ['50г', '100г', '500г', '1кг'],
    translations: [
      { language: "en", name: "", description: "", shortDescription: "", seoTitle: "", seoDescription: "" },
      { language: "ru", name: "", description: "", shortDescription: "", seoTitle: "", seoDescription: "" },
      { language: "ua", name: "", description: "", shortDescription: "", seoTitle: "", seoDescription: "" }
    ]
  });

  const [categoryForm, setCategoryForm] = useState<CategoryFormData>({
    imageUrl: "",
    isActive: true,
    sortOrder: 0,
    translations: [
      { language: "en", name: "", description: "", seoTitle: "", seoDescription: "" },
      { language: "ru", name: "", description: "", seoTitle: "", seoDescription: "" },
      { language: "ua", name: "", description: "", seoTitle: "", seoDescription: "" }
    ]
  });

  // Check authentication and authorization
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }

    if (!authLoading && isAuthenticated && (user as any)?.role !== 'admin' && (user as any)?.role !== 'editor') {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access the admin panel.",
        variant: "destructive",
      });
      navigate('/');
      return;
    }
  }, [authLoading, isAuthenticated, user, toast, navigate]);

  // Data queries
  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ["/api/products", { lang: language }],
    enabled: isAuthenticated && ((user as any)?.role === 'admin' || (user as any)?.role === 'editor'),
  });

  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ["/api/categories", { lang: language }],
    enabled: isAuthenticated && ((user as any)?.role === 'admin' || (user as any)?.role === 'editor'),
  });

  const { data: ordersData, isLoading: ordersLoading } = useQuery({
    queryKey: ["/api/admin/orders"],
    enabled: isAuthenticated && ((user as any)?.role === 'admin' || (user as any)?.role === 'editor'),
  });

  // Mutations
  const createProductMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/admin/products", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Success", description: "Product created successfully" });
      setProductDialogOpen(false);
      resetProductForm();
    },
    onError: handleMutationError,
  });

  const updateProductMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await apiRequest("PUT", `/api/admin/products/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Success", description: "Product updated successfully" });
      setProductDialogOpen(false);
      resetProductForm();
    },
    onError: handleMutationError,
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/admin/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Success", description: "Product deleted successfully" });
    },
    onError: handleMutationError,
  });

  const createCategoryMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/admin/categories", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Успіх", description: "Категорію створено" });
      setCategoryDialogOpen(false);
      resetCategoryForm();
    },
    onError: handleMutationError,
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await apiRequest("PUT", `/api/admin/categories/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      // Убрано навязчивое уведомление при обновлении категории
      setCategoryDialogOpen(false);
      resetCategoryForm();
    },
    onError: handleMutationError,
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/admin/categories/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Success", description: "Category deleted successfully" });
    },
    onError: handleMutationError,
  });

  const updateOrderStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return await apiRequest("PUT", `/api/admin/orders/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
      toast({ title: "Success", description: "Order status updated successfully" });
    },
    onError: handleMutationError,
  });

  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ id, isFeatured }: { id: string; isFeatured: boolean }) => {
      return await apiRequest("PUT", `/api/admin/products/${id}/featured`, { isFeatured });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
    },
    onError: handleMutationError,
  });

  function handleMutationError(error: any) {
    if (isUnauthorizedError(error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
    toast({
      title: t('error'),
      description: error.message || "An error occurred",
      variant: "destructive",
    });
  }

  function resetProductForm() {
    setProductForm({
      categoryId: "",
      price: "",
      basePriceFor: "100g",
      imageUrl: "",
      imageUrl2: "",
      isActive: true,
      isFeatured: false,
      sortOrder: 0,
      availablePackages: ['50г', '100г', '500г', '1кг'],
      translations: [
        { language: "en", name: "", description: "", shortDescription: "", seoTitle: "", seoDescription: "" },
        { language: "ru", name: "", description: "", shortDescription: "", seoTitle: "", seoDescription: "" },
        { language: "ua", name: "", description: "", shortDescription: "", seoTitle: "", seoDescription: "" }
      ]
    });
    setEditingProduct(null);
  }

  function resetCategoryForm() {
    setCategoryForm({
      imageUrl: "",
      isActive: true,
      sortOrder: 0,
      translations: [
        { language: "en", name: "", description: "", seoTitle: "", seoDescription: "" },
        { language: "ru", name: "", description: "", seoTitle: "", seoDescription: "" },
        { language: "ua", name: "", description: "", seoTitle: "", seoDescription: "" }
      ]
    });
    setEditingCategory(null);
  }

  function handleEditProduct(product: any) {
    setEditingProduct(product);
    setProductForm({
      categoryId: product.categoryId,
      price: product.price,
      basePriceFor: product.basePriceFor || "100g",
      imageUrl: product.imageUrl || "",
      imageUrl2: product.imageUrl2 || "",
      isActive: product.isActive,
      isFeatured: product.isFeatured,
      sortOrder: product.sortOrder,
      availablePackages: product.availablePackages || ['50г', '100г', '500г', '1кг'],
      translations: [
        { 
          language: "en", 
          name: product.translations?.find((t: any) => t.language === "en")?.name || "",
          description: product.translations?.find((t: any) => t.language === "en")?.description || "",
          shortDescription: product.translations?.find((t: any) => t.language === "en")?.shortDescription || "",
          seoTitle: product.translations?.find((t: any) => t.language === "en")?.seoTitle || "",
          seoDescription: product.translations?.find((t: any) => t.language === "en")?.seoDescription || ""
        },
        { 
          language: "ru", 
          name: product.translations?.find((t: any) => t.language === "ru")?.name || "",
          description: product.translations?.find((t: any) => t.language === "ru")?.description || "",
          shortDescription: product.translations?.find((t: any) => t.language === "ru")?.shortDescription || "",
          seoTitle: product.translations?.find((t: any) => t.language === "ru")?.seoTitle || "",
          seoDescription: product.translations?.find((t: any) => t.language === "ru")?.seoDescription || ""
        },
        { 
          language: "ua", 
          name: product.translations?.find((t: any) => t.language === "ua")?.name || "",
          description: product.translations?.find((t: any) => t.language === "ua")?.description || "",
          shortDescription: product.translations?.find((t: any) => t.language === "ua")?.shortDescription || "",
          seoTitle: product.translations?.find((t: any) => t.language === "ua")?.seoTitle || "",
          seoDescription: product.translations?.find((t: any) => t.language === "ua")?.seoDescription || ""
        }
      ]
    });
    setProductDialogOpen(true);
  }

  function handleEditCategory(category: any) {
    setEditingCategory(category);
    setCategoryForm({
      imageUrl: category.imageUrl || "",
      isActive: category.isActive,
      sortOrder: category.sortOrder,
      translations: [
        { 
          language: "en", 
          name: category.translations?.find((t: any) => t.language === "en")?.name || "",
          description: category.translations?.find((t: any) => t.language === "en")?.description || "",
          seoTitle: category.translations?.find((t: any) => t.language === "en")?.seoTitle || "",
          seoDescription: category.translations?.find((t: any) => t.language === "en")?.seoDescription || ""
        },
        { 
          language: "ru", 
          name: category.translations?.find((t: any) => t.language === "ru")?.name || "",
          description: category.translations?.find((t: any) => t.language === "ru")?.description || "",
          seoTitle: category.translations?.find((t: any) => t.language === "ru")?.seoTitle || "",
          seoDescription: category.translations?.find((t: any) => t.language === "ru")?.seoDescription || ""
        },
        { 
          language: "ua", 
          name: category.translations?.find((t: any) => t.language === "ua")?.name || "",
          description: category.translations?.find((t: any) => t.language === "ua")?.description || "",
          seoTitle: category.translations?.find((t: any) => t.language === "ua")?.seoTitle || "",
          seoDescription: category.translations?.find((t: any) => t.language === "ua")?.seoDescription || ""
        }
      ]
    });
    setCategoryDialogOpen(true);
  }

  function handleSubmitProduct(e: React.FormEvent) {
    e.preventDefault();
    // Автозаполнение переводов RU/EN из UA, если они пустые
  const uaTranslation = productForm.translations.find(t => t.language === "ua") || { name: "", description: "", shortDescription: "", seoTitle: "", seoDescription: "" };
    const translations = productForm.translations.map(t => {
      if ((t.language === "ru" || t.language === "en") && (!t.name || t.name.trim() === "")) {
        return { ...t, name: uaTranslation.name || "", description: uaTranslation.description || "", shortDescription: uaTranslation.shortDescription || "", seoTitle: uaTranslation.seoTitle || "", seoDescription: uaTranslation.seoDescription || "" };
      }
      return t;
    });
    // Проверка обязательности поля UA
    if (!uaTranslation.name || uaTranslation.name.trim() === "") {
      toast({ title: "Помилка", description: "Поле названия на украинском обязательно!", variant: "destructive" });
      return;
    }
    const data = {
      product: {
        categoryId: productForm.categoryId,
        price: parseFloat(productForm.price) || 0,
        imageUrl: productForm.imageUrl,
        isActive: productForm.isActive,
        isFeatured: productForm.isFeatured,
        sortOrder: productForm.sortOrder,
        availablePackages: productForm.availablePackages,
      },
      translations,
    };
    if (editingProduct) {
      updateProductMutation.mutate({ id: editingProduct.id, data });
    } else {
      createProductMutation.mutate(data);
    }
  }

  function handleSubmitCategory(e: React.FormEvent) {
    e.preventDefault();
    // Автозаполнение переводов RU/EN из UA, если они пустые
  const uaTranslation = categoryForm.translations.find(t => t.language === "ua") || { name: "", description: "", seoTitle: "", seoDescription: "" };
    const translations = categoryForm.translations.map(t => {
      if ((t.language === "ru" || t.language === "en") && (!t.name || t.name.trim() === "")) {
        return { ...t, name: uaTranslation.name || "", description: uaTranslation.description || "", seoTitle: uaTranslation.seoTitle || "", seoDescription: uaTranslation.seoDescription || "" };
      }
      return t;
    });
    // Проверка обязательности поля UA
    if (!uaTranslation.name || uaTranslation.name.trim() === "") {
      toast({ title: "Помилка", description: "Поле названия на украинском обязательно!", variant: "destructive" });
      return;
    }
    const data = {
      category: {
        imageUrl: categoryForm.imageUrl,
        isActive: categoryForm.isActive,
        sortOrder: categoryForm.sortOrder,
      },
      translations,
    };
    if (editingCategory) {
      updateCategoryMutation.mutate({ id: editingCategory.id, data });
    } else {
      createCategoryMutation.mutate(data);
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar 
          onAuthOpen={() => setAuthModalOpen(true)}
          onFavoritesOpen={() => setFavoritesModalOpen(true)}
        />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Skeleton className="h-8 w-48 mx-auto mb-4" />
            <Skeleton className="h-4 w-32 mx-auto" />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated || ((user as any)?.role !== 'admin' && (user as any)?.role !== 'editor')) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar 
          onAuthOpen={() => setAuthModalOpen(true)}
          onFavoritesOpen={() => setFavoritesModalOpen(true)}
        />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-primary mb-4">Access Denied</h1>
            <p className="text-gray-600">You don't have permission to access this page.</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar 
        onAuthOpen={() => setAuthModalOpen(true)}
        onFavoritesOpen={() => setFavoritesModalOpen(true)}
      />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-primary mb-2">{t('admin_panel')}</h1>
          <p className="text-gray-600">Manage your products, categories, and orders</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="products" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              {t('products')}
            </TabsTrigger>
            <TabsTrigger value="categories" className="flex items-center gap-2">
              <Tags className="h-4 w-4" />
              {t('categories')}
            </TabsTrigger>
            <TabsTrigger value="orders" className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              {t('orders')}
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Globe className="h-4 w-4" />
              {t('languages')}
            </TabsTrigger>
          </TabsList>

          {/* Products Tab */}
          <TabsContent value="products" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{t('product_management')}</CardTitle>
                    <CardDescription>Manage your product catalog</CardDescription>
                  </div>
                  <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
                    <DialogTrigger asChild>
                      <Button onClick={resetProductForm} className="bg-secondary hover:bg-yellow-500">
                        <Plus className="h-4 w-4 mr-2" />
                        {t('add_product')}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>
                          {editingProduct ? `{t('edit')} {t('products')}` : `{t('add_product')}`}
                        </DialogTitle>
                        <DialogDescription>
                          {editingProduct ? 'Update product information and translations' : 'Create a new product with translations'}
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleSubmitProduct} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="categoryId">{t('category')}</Label>
                            <Select 
                              value={productForm.categoryId} 
                              onValueChange={(value) => setProductForm(prev => ({ ...prev, categoryId: value }))}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder={t('category')} />
                              </SelectTrigger>
                              <SelectContent>
                                {Array.isArray(categories) && categories.map((category: any) => (
                                  <SelectItem key={category.id} value={category.id}>
                                    {category.translations?.find((t: any) => t.language === language)?.name ||
                                     category.translations?.[0]?.name || 'Unnamed Category'}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label htmlFor="price">{t('price')} (₴)</Label>
                            <Input
                              id="price"
                              type="number"
                              step="0.01"
                              value={productForm.price}
                              onChange={(e) => setProductForm(prev => ({ ...prev, price: e.target.value }))}
                              required
                            />
                          </div>

                          <div>
                            <Label htmlFor="basePriceFor">Цена указана за</Label>
                            <Select 
                              value={productForm.basePriceFor || "100g"} 
                              onValueChange={(value) => setProductForm(prev => ({ ...prev, basePriceFor: value }))}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Выберите фасовку" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="50g">50г</SelectItem>
                                <SelectItem value="100g">100г</SelectItem>
                                <SelectItem value="500g">500г</SelectItem>
                                <SelectItem value="1kg">1кг</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>Основное фото</Label>
                            <div className="space-y-2">
                              <Input
                                type="url"
                                value={productForm.imageUrl}
                                onChange={(e) => setProductForm(prev => ({ ...prev, imageUrl: e.target.value }))}
                                placeholder="Ссылка на основное фото"
                              />
                              <div className="text-center text-sm text-muted-foreground">або</div>
                              <SimpleFileUploader
                                onUploadComplete={(publicUrl) => {
                                  setProductForm(prev => ({ 
                                    ...prev, 
                                    imageUrl: publicUrl
                                  }));
                                }}
                                buttonClassName="w-full"
                              >
                                Завантажити зображення
                              </SimpleFileUploader>
                            </div>
                          </div>

                          <div>
                            <Label>Фото при наведении (применение)</Label>
                            <div className="space-y-2">
                              <Input
                                type="url"
                                value={productForm.imageUrl2 || ""}
                                onChange={(e) => setProductForm(prev => ({ ...prev, imageUrl2: e.target.value }))}
                                placeholder="Ссылка на фото применения"
                              />
                              <div className="text-center text-sm text-muted-foreground">або</div>
                              <SimpleFileUploader
                                onUploadComplete={(publicUrl) => {
                                  setProductForm(prev => ({ 
                                    ...prev, 
                                    imageUrl2: publicUrl
                                  }));
                                }}
                                buttonClassName="w-full"
                              >
                                Завантажити фото применення
                              </SimpleFileUploader>
                            </div>
                          </div>

                          <div>
                            <Label htmlFor="sortOrder">{t('sort_order')}</Label>
                            <Input
                              id="sortOrder"
                              type="number"
                              value={productForm.sortOrder}
                              onChange={(e) => setProductForm(prev => ({ ...prev, sortOrder: parseInt(e.target.value) }))}
                            />
                          </div>
                          <div>
                            <Label htmlFor="availablePackages">{t('available_packages')}</Label>
                            <div className="space-y-2">
                              {['50г', '100г', '500г', '1кг'].map((pkg) => (
                                <div key={pkg} className="flex items-center space-x-2">
                                  <input
                                    type="checkbox"
                                    id={`pkg-${pkg}`}
                                    checked={productForm.availablePackages?.includes(pkg) || false}
                                    onChange={(e) => {
                                      const packages = productForm.availablePackages || [];
                                      if (e.target.checked) {
                                        setProductForm(prev => ({ 
                                          ...prev, 
                                          availablePackages: [...packages, pkg] 
                                        }));
                                      } else {
                                        setProductForm(prev => ({ 
                                          ...prev, 
                                          availablePackages: packages.filter(p => p !== pkg) 
                                        }));
                                      }
                                    }}
                                    className="rounded border-gray-300 text-primary focus:ring-primary"
                                  />
                                  <Label htmlFor={`pkg-${pkg}`}>{pkg}</Label>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h3 className="text-lg font-semibold">{t('translations')}</h3>
                          <Tabs defaultValue="ua" className="w-full">
                            <TabsList>
                              <TabsTrigger value="ua">Українська</TabsTrigger>
                              <TabsTrigger value="ru">Русский</TabsTrigger>
                              <TabsTrigger value="en">English</TabsTrigger>
                            </TabsList>
                            {['en', 'ru', 'ua'].map((lang) => (
                              <TabsContent key={lang} value={lang} className="space-y-4">
                                <div>
                                  <Label>{t('name')} ({lang.toUpperCase()})</Label>
                                  <Input
                                    value={productForm.translations.find(t => t.language === lang)?.name || ''}
                                    onChange={(e) => {
                                      setProductForm(prev => ({
                                        ...prev,
                                        translations: prev.translations.map(t => 
                                          t.language === lang ? { ...t, name: e.target.value } : t
                                        )
                                      }));
                                    }}
                                    required
                                  />
                                </div>
                                <div>
                                  <Label>{t('short_description')} ({lang.toUpperCase()})</Label>
                                  <Textarea
                                    value={productForm.translations.find(t => t.language === lang)?.shortDescription || ''}
                                    onChange={(e) => {
                                      setProductForm(prev => ({
                                        ...prev,
                                        translations: prev.translations.map(t => 
                                          t.language === lang ? { ...t, shortDescription: e.target.value } : t
                                        )
                                      }));
                                    }}
                                  />
                                </div>
                                <div>
                                  <Label>{t('description')} ({lang.toUpperCase()})</Label>
                                  <Textarea
                                    rows={4}
                                    value={productForm.translations.find(t => t.language === lang)?.description || ''}
                                    onChange={(e) => {
                                      setProductForm(prev => ({
                                        ...prev,
                                        translations: prev.translations.map(t => 
                                          t.language === lang ? { ...t, description: e.target.value } : t
                                        )
                                      }));
                                    }}
                                  />
                                </div>
                              </TabsContent>
                            ))}
                          </Tabs>
                        </div>

                        <DialogFooter>
                          <Button type="button" variant="outline" onClick={() => setProductDialogOpen(false)}>
                            {t('cancel')}
                          </Button>
                          <Button 
                            type="submit" 
                            disabled={createProductMutation.isPending || updateProductMutation.isPending}
                            className="bg-secondary hover:bg-yellow-500"
                          >
                            {editingProduct ? 'Update Product' : 'Create Product'}
                          </Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                {productsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Image</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Рекомендуемый</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(productsData as any)?.products?.map((product: any) => {
                        const translation = product.translations?.find((t: any) => t.language === language) || 
                                          product.translations?.[0];
                        return (
                          <TableRow key={product.id}>
                            <TableCell>
                              <img
                                src={product.imageUrl || "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=100&h=100"}
                                alt={translation?.name || "Product"}
                                className="w-12 h-12 object-cover rounded-lg"
                              />
                            </TableCell>
                            <TableCell className="font-medium">
                              {translation?.name || "Unnamed Product"}
                            </TableCell>
                            <TableCell>
                              {product.category?.translations?.find((t: any) => t.language === language)?.name ||
                               product.category?.translations?.[0]?.name || "No Category"}
                            </TableCell>
                            <TableCell>${product.price}</TableCell>
                            <TableCell>
                              <Badge variant={product.isActive ? "default" : "secondary"}>
                                {product.isActive ? t('active') : t('inactive')}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleFeaturedMutation.mutate({ 
                                  id: product.id, 
                                  isFeatured: !product.isFeatured 
                                })}
                                className="p-1"
                                disabled={toggleFeaturedMutation.isPending}
                              >
                                <Heart 
                                  className={`h-5 w-5 ${
                                    product.isFeatured 
                                      ? 'fill-red-500 text-red-500' 
                                      : 'text-gray-400 hover:text-red-400'
                                  }`}
                                />
                              </Button>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center space-x-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditProduct(product)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                {(user as any)?.role === 'admin' && (
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => deleteProductMutation.mutate(product.id)}
                                    disabled={deleteProductMutation.isPending}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Categories Tab */}
          <TabsContent value="categories" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Category Management</CardTitle>
                    <CardDescription>Organize your products into categories</CardDescription>
                  </div>
                  <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
                    <DialogTrigger asChild>
                      <Button onClick={resetCategoryForm} className="bg-secondary hover:bg-yellow-500">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Category
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>
                          {editingCategory ? 'Edit Category' : 'Add New Category'}
                        </DialogTitle>
                        <DialogDescription>
                          {editingCategory ? 'Update category information and translations' : 'Create a new category with translations'}
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleSubmitCategory} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                          <div>
                            <Label>{t('image')}</Label>
                            <div className="space-y-2">
                              <Input
                                type="text"
                                value={categoryForm.imageUrl}
                                onChange={(e) => setCategoryForm(prev => ({ ...prev, imageUrl: e.target.value }))}
                                placeholder={t('image_url')}
                                required
                              />
                              <div className="text-center text-sm text-muted-foreground">або</div>
                              <SimpleFileUploader
                                onUploadComplete={(publicUrl) => {
                                  console.log('Setting category imageUrl to:', publicUrl);
                                  setCategoryForm(prev => ({ 
                                    ...prev, 
                                    imageUrl: publicUrl
                                  }));
                                  console.log('Category form updated');
                                }}
                                buttonClassName="w-full"
                              >
                                Завантажити зображення
                              </SimpleFileUploader>
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="categorySortOrder">Sort Order</Label>
                            <Input
                              id="categorySortOrder"
                              type="number"
                              value={categoryForm.sortOrder}
                              onChange={(e) => setCategoryForm(prev => ({ ...prev, sortOrder: parseInt(e.target.value) }))}
                            />
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h3 className="text-lg font-semibold">{t('translations')}</h3>
                          <Tabs defaultValue="ua" className="w-full">
                            <TabsList>
                              <TabsTrigger value="ua">Українська</TabsTrigger>
                              <TabsTrigger value="ru">Русский</TabsTrigger>
                              <TabsTrigger value="en">English</TabsTrigger>
                            </TabsList>
                            {['en', 'ru', 'ua'].map((lang) => (
                              <TabsContent key={lang} value={lang} className="space-y-4">
                                <div>
                                  <Label>{t('name')} ({lang.toUpperCase()})</Label>
                                  <Input
                                    value={categoryForm.translations.find(t => t.language === lang)?.name || ''}
                                    onChange={(e) => {
                                      setCategoryForm(prev => ({
                                        ...prev,
                                        translations: prev.translations.map(t => 
                                          t.language === lang ? { ...t, name: e.target.value } : t
                                        )
                                      }));
                                    }}
                                    required
                                  />
                                </div>
                                <div>
                                  <Label>{t('description')} ({lang.toUpperCase()})</Label>
                                  <Textarea
                                    rows={4}
                                    value={categoryForm.translations.find(t => t.language === lang)?.description || ''}
                                    onChange={(e) => {
                                      setCategoryForm(prev => ({
                                        ...prev,
                                        translations: prev.translations.map(t => 
                                          t.language === lang ? { ...t, description: e.target.value } : t
                                        )
                                      }));
                                    }}
                                  />
                                </div>
                              </TabsContent>
                            ))}
                          </Tabs>
                        </div>

                        <DialogFooter>
                          <Button type="button" variant="outline" onClick={() => setCategoryDialogOpen(false)}>
                            {t('cancel')}
                          </Button>
                          <Button 
                            type="submit" 
                            disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                            className="bg-secondary hover:bg-yellow-500"
                          >
                            {editingCategory ? 'Update Category' : 'Create Category'}
                          </Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                {categoriesLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Image</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Slug</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Array.isArray(categories) && categories.map((category: any) => {
                        const translation = category.translations?.find((t: any) => t.language === language) || 
                                          category.translations?.[0];
                        return (
                          <TableRow key={category.id}>
                            <TableCell>
                              <img
                                src={category.imageUrl || "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=100&h=100"}
                                alt={translation?.name || "Category"}
                                className="w-12 h-12 object-cover rounded-lg"
                              />
                            </TableCell>
                            <TableCell className="font-medium">
                              {translation?.name || "Unnamed Category"}
                            </TableCell>
                            <TableCell>{category.slug}</TableCell>
                            <TableCell>
                              <Badge variant={category.isActive ? "default" : "secondary"}>
                                {category.isActive ? t('active') : t('inactive')}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center space-x-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditCategory(category)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                {(user as any)?.role === 'admin' && (
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => deleteCategoryMutation.mutate(category.id)}
                                    disabled={deleteCategoryMutation.isPending}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Orders Tab */}
          <TabsContent value="orders" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Order Management</CardTitle>
                <CardDescription>View and manage customer orders</CardDescription>
              </CardHeader>
              <CardContent>
                {ordersLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : (ordersData as any)?.orders?.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Phone</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(ordersData as any).orders.map((order: any) => (
                        <TableRow key={order.id}>
                          <TableCell className="font-medium">
                            {order.id.substring(0, 8)}...
                          </TableCell>
                          <TableCell>{order.customerName}</TableCell>
                          <TableCell>{order.customerPhone}</TableCell>
                          <TableCell>
                            <Select
                              value={order.status}
                              onValueChange={(status) => updateOrderStatusMutation.mutate({ id: order.id, status })}
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="confirmed">Confirmed</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            {new Date(order.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Button variant="outline" size="sm">
                              View Details
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No orders found</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Language Settings</CardTitle>
                <CardDescription>Manage multilingual content</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 border rounded-lg">
                      <h3 className="font-semibold mb-2">English (EN)</h3>
                      <p className="text-sm text-gray-600">Primary language</p>
                      <Badge className="mt-2">Active</Badge>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <h3 className="font-semibold mb-2">Russian (RU)</h3>
                      <p className="text-sm text-gray-600">Secondary language</p>
                      <Badge className="mt-2">Active</Badge>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <h3 className="font-semibold mb-2">Ukrainian (UA)</h3>
                      <p className="text-sm text-gray-600">Secondary language</p>
                      <Badge className="mt-2">Active</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <Footer />

      <AuthModal 
        open={authModalOpen} 
        onOpenChange={setAuthModalOpen} 
      />
    </div>
  );
}
