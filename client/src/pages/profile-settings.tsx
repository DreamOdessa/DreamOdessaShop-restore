import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, User, Mail, Lock, Camera, Check, X, Upload, Loader2, Bell, Phone } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useLanguage } from "@/components/language-provider";
import { useToast } from "@/hooks/use-toast";
import type { User as UserType, UpdateProfileData, EmailVerificationData, ChangePasswordData } from "@shared/schema";
import { updateProfileSchema, emailVerificationSchema, changePasswordSchema } from "@shared/schema";

export default function ProfileSettingsPage() {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const [showCodeInput, setShowCodeInput] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  
  // Phone change states
  const [showPhoneChange, setShowPhoneChange] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [phoneChangeStep, setPhoneChangeStep] = useState<'input' | 'verify' | 'completed'>('input');

  const { data: user, isLoading: userLoading } = useQuery<UserType>({
    queryKey: ['/api/auth/user'],
    retry: false,
  });

  // Profile form
  const profileForm = useForm<UpdateProfileData>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      email: user?.email || "",
      phone: user?.phone || "",
      profileImageUrl: user?.profileImageUrl || "",
      notificationPreference: (user?.notificationPreference as "email" | "telegram" | "both") || "telegram",
    },
  });

  // Email verification form
  const emailForm = useForm<EmailVerificationData>({
    resolver: zodResolver(emailVerificationSchema),
    defaultValues: {
      email: "",
    },
  });

  // Password change form
  const passwordForm = useForm<ChangePasswordData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  // Update profile info whenever user data changes
  React.useEffect(() => {
    if (user) {
      profileForm.reset({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        phone: user.phone || "",
        profileImageUrl: user.profileImageUrl || "",
        notificationPreference: (user.notificationPreference as "email" | "telegram" | "both") || "telegram",
      });
    }
  }, [user, profileForm]);

  // Profile update mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: UpdateProfileData) => {
      const response = await apiRequest("PATCH", "/api/auth/profile", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      toast({
        title: "Успіх",
        description: "Профіль оновлено успішно",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Помилка",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Email verification mutation
  const sendEmailVerificationMutation = useMutation({
    mutationFn: async (data: EmailVerificationData) => {
      const response = await apiRequest("POST", "/api/auth/send-email-verification", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Успіх", 
        description: "Код підтвердження надіслано на вашу електронну пошту",
      });
      setShowCodeInput(true);
    },
    onError: (error: Error) => {
      toast({
        title: "Помилка",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Email verification code mutation
  const verifyEmailCodeMutation = useMutation({
    mutationFn: async (code: string) => {
      const response = await apiRequest("POST", "/api/auth/verify-email", { code });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Успіх",
        description: "Email успішно підтверджено",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      setShowCodeInput(false);
      setVerificationCode("");
    },
    onError: (error: Error) => {
      toast({
        title: "Помилка",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Password change mutation
  const changePasswordMutation = useMutation({
    mutationFn: async (data: ChangePasswordData) => {
      const response = await apiRequest("PATCH", "/api/auth/change-password", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Успіх",
        description: "Пароль змінено успішно",
      });
      passwordForm.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Помилка",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Phone change mutation
  const changePhoneMutation = useMutation({
    mutationFn: async (phone: string) => {
      const response = await apiRequest("POST", "/api/auth/request-phone-change", { newPhone: phone });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Успіх",
        description: "Запит на зміну номера надіслано. Підтвердіть номер через Telegram бот @DREAM_zakbot",
      });
      setPhoneChangeStep('verify');
    },
    onError: (error: Error) => {
      toast({
        title: "Помилка",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Phone verification polling
  const { data: phoneVerificationStatus } = useQuery({
    queryKey: ['/api/telegram/verification-status', newPhone],
    queryFn: () => fetch(`/api/telegram/verification-status/${encodeURIComponent(newPhone)}`).then(res => res.json()),
    refetchInterval: phoneChangeStep === 'verify' ? 2000 : false,
    enabled: phoneChangeStep === 'verify' && newPhone.length > 0,
  });

  // Handle phone verification completion
  React.useEffect(() => {
    if (phoneVerificationStatus?.verified && phoneChangeStep === 'verify') {
      setPhoneChangeStep('completed');
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      toast({
        title: "Успіх",
        description: "Номер телефону успішно змінено",
      });
      setShowPhoneChange(false);
      setNewPhone("");
      setPhoneChangeStep('input');
    }
  }, [phoneVerificationStatus, phoneChangeStep, queryClient, toast]);

  // Avatar upload handler
  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Помилка",
        description: "Файл занадто великий. Максимальний розмір: 5MB",
        variant: "destructive",
      });
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Помилка",
        description: "Будь ласка, оберіть файл зображення",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload/avatar', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Помилка завантаження файлу');
      }

      const result = await response.json();
      
      // Update profile with new avatar URL
      profileForm.setValue('profileImageUrl', result.url);
      updateProfileMutation.mutate(profileForm.getValues());

    } catch (error) {
      toast({
        title: "Помилка",
        description: "Не вдалося завантажити зображення",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <Loader2 className="h-8 w-8 animate-spin text-white" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    setLocation('/profile');
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 relative">
      {/* Vertical Back Button */}
      <div className="fixed left-4 top-1/2 transform -translate-y-1/2 z-50">
        <Link href="/profile">
          <button 
            className="bg-black/20 hover:bg-black/40 backdrop-blur-sm text-white p-3 rounded-r-lg transition-all duration-300 border border-white/10 hover:border-white/20 group"
            data-testid="button-back-profile"
          >
            <ArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform duration-300" />
          </button>
        </Link>
      </div>

      <div className="container mx-auto px-4 py-8 pl-20">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-white mb-2">
              Налаштування профілю
            </h1>
            <p className="text-white/70">
              Керуйте своїми особистими даними та налаштуваннями
            </p>
          </div>

          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-white/10 backdrop-blur-sm border-white/20">
              <TabsTrigger value="profile" className="data-[state=active]:bg-white/20 text-white">
                <User className="h-4 w-4 mr-2" />
                Профіль
              </TabsTrigger>
              <TabsTrigger value="email" className="data-[state=active]:bg-white/20 text-white">
                <Mail className="h-4 w-4 mr-2" />
                Email
              </TabsTrigger>
              <TabsTrigger value="notifications" className="data-[state=active]:bg-white/20 text-white">
                <Bell className="h-4 w-4 mr-2" />
                Сповіщення
              </TabsTrigger>
              <TabsTrigger value="security" className="data-[state=active]:bg-white/20 text-white">
                <Lock className="h-4 w-4 mr-2" />
                Безпека
              </TabsTrigger>
            </TabsList>

            {/* Profile Tab */}
            <TabsContent value="profile">
              <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
                <CardHeader>
                  <CardTitle>Особисті дані</CardTitle>
                  <CardDescription className="text-white/70">
                    Оновіть свою особисту інформацію
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Avatar Section */}
                  <div className="flex flex-col items-center space-y-4">
                    <div className="relative">
                      {user.profileImageUrl ? (
                        <img
                          src={user.profileImageUrl}
                          alt="Avatar"
                          className="w-24 h-24 rounded-full object-cover border-4 border-white/20"
                        />
                      ) : (
                        <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center border-4 border-white/20">
                          <User className="h-12 w-12 text-white/60" />
                        </div>
                      )}
                      <div className="absolute bottom-0 right-0">
                        <label 
                          htmlFor="avatar-upload" 
                          className="bg-blue-500 hover:bg-blue-600 text-white p-2 rounded-full cursor-pointer transition-colors shadow-lg"
                        >
                          {isUploading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Camera className="h-4 w-4" />
                          )}
                        </label>
                        <input
                          id="avatar-upload"
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                          disabled={isUploading}
                        />
                      </div>
                    </div>
                    <p className="text-sm text-white/60 text-center">
                      Натисніть на камеру, щоб змінити аватарку
                    </p>
                  </div>

                  <Separator className="bg-white/20" />

                  <Form {...profileForm}>
                    <form onSubmit={profileForm.handleSubmit((data) => updateProfileMutation.mutate(data))} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={profileForm.control}
                          name="firstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white">Ім'я</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
                                  placeholder="Введіть ім'я"
                                  data-testid="input-first-name"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={profileForm.control}
                          name="lastName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white">Прізвище</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
                                  placeholder="Введіть прізвище"
                                  data-testid="input-last-name"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Email - Read Only Display */}
                      <div className="space-y-2">
                        <Label className="text-white flex items-center">
                          Email
                          {user?.isEmailVerified ? (
                            <Badge className="ml-2 bg-green-500/20 text-green-300 border-green-300/30">
                              <Check className="h-3 w-3 mr-1" />
                              Підтверджено
                            </Badge>
                          ) : user?.email ? (
                            <Badge className="ml-2 bg-yellow-500/20 text-yellow-300 border-yellow-300/30">
                              <X className="h-3 w-3 mr-1" />
                              Не підтверджено
                            </Badge>
                          ) : null}
                        </Label>
                        <div className="p-3 bg-white/5 border border-white/20 rounded-md text-white">
                          {user?.email || "Не вказано"}
                        </div>
                        {!user.email && (
                          <p className="text-sm text-white/60">
                            Додайте email у вкладці "Сповіщення" для отримання інформації про новинки
                          </p>
                        )}
                      </div>

                      {/* Phone - Read Only Display */}
                      <div className="space-y-2">
                        <Label className="text-white">Телефон</Label>
                        <div className="p-3 bg-white/5 border border-white/20 rounded-md text-white/70">
                          {user.phone || "Не вказано"}
                        </div>
                        <p className="text-sm text-white/60">
                          Для зміни номера телефону перейдіть у вкладку "Безпека"
                        </p>
                      </div>

                      <Button
                        type="submit"
                        disabled={updateProfileMutation.isPending}
                        className="bg-blue-500 hover:bg-blue-600 text-white"
                        data-testid="button-save-profile"
                      >
                        {updateProfileMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Збереження...
                          </>
                        ) : (
                          "Зберегти зміни"
                        )}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Email Tab */}
            <TabsContent value="email">
              <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
                <CardHeader>
                  <CardTitle>Підтвердження email</CardTitle>
                  <CardDescription className="text-white/70">
                    Підтвердіть свою електронну пошту для додаткової безпеки
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                    <div>
                      <p className="font-medium">Поточний email:</p>
                      <p className="text-white/70">{user.email || "Не вказано"}</p>
                    </div>
                    {user.isEmailVerified ? (
                      <Badge className="bg-green-500/20 text-green-300 border-green-300/30">
                        <Check className="h-4 w-4 mr-1" />
                        Підтверджено
                      </Badge>
                    ) : (
                      <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-300/30">
                        <X className="h-4 w-4 mr-1" />
                        Не підтверджено
                      </Badge>
                    )}
                  </div>

                  {!user.isEmailVerified && (
                    <>
                      <Separator className="bg-white/20" />
                      <Form {...emailForm}>
                        <form onSubmit={emailForm.handleSubmit((data) => sendEmailVerificationMutation.mutate(data))} className="space-y-4">
                          <FormField
                            control={emailForm.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white">Новий email для підтвердження</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    type="email"
                                    className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
                                    placeholder="Введіть email"
                                    data-testid="input-verification-email"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <Button
                            type="submit"
                            disabled={sendEmailVerificationMutation.isPending}
                            className="bg-blue-500 hover:bg-blue-600 text-white"
                            data-testid="button-send-verification"
                          >
                            {sendEmailVerificationMutation.isPending ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Надсилання...
                              </>
                            ) : (
                              "Надіслати код підтвердження"
                            )}
                          </Button>
                        </form>
                      </Form>

                      {showCodeInput && (
                        <>
                          <Separator className="bg-white/20" />
                          <div className="space-y-4">
                            <Label className="text-white">Код підтвердження</Label>
                            <div className="flex space-x-2">
                              <Input
                                type="text"
                                value={verificationCode}
                                onChange={(e) => setVerificationCode(e.target.value)}
                                className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
                                placeholder="Введіть 6-значний код"
                                maxLength={6}
                                data-testid="input-verification-code"
                              />
                              <Button
                                onClick={() => verifyEmailCodeMutation.mutate(verificationCode)}
                                disabled={verifyEmailCodeMutation.isPending || verificationCode.length < 6}
                                className="bg-green-500 hover:bg-green-600 text-white"
                                data-testid="button-verify-code"
                              >
                                {verifyEmailCodeMutation.isPending ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  "Підтвердити"
                                )}
                              </Button>
                            </div>
                            <p className="text-sm text-white/70">
                              Введіть 6-значний код з вашої електронної пошти
                            </p>
                          </div>
                        </>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Notifications Tab */}
            <TabsContent value="notifications">
              <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
                <CardHeader>
                  <CardTitle>Налаштування сповіщень</CardTitle>
                  <CardDescription className="text-white/70">
                    Виберіть спосіб отримання сповіщень про нові продукти, знижки та акції
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <Form {...profileForm}>
                    <form onSubmit={profileForm.handleSubmit((data) => {
                      // Only update if email is different from current email
                      if (data.email !== user?.email) {
                        updateProfileMutation.mutate(data);
                      } else {
                        toast({
                          title: "Інформація",
                          description: "Email вже збережено",
                        });
                      }
                    })} className="space-y-6">
                      {/* Email Input Section */}
                      <div className="p-4 bg-white/5 rounded-lg space-y-4">
                        <h3 className="text-lg font-semibold text-white flex items-center">
                          <Mail className="mr-2 h-5 w-5" />
                          Email для сповіщень
                        </h3>
                        <p className="text-white/70 text-sm">
                          Додайте email адресу для отримання інформації про нові продукти та акції
                        </p>
                        
                        <FormField
                          control={profileForm.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white flex items-center">
                                Email адреса
                                {user?.isEmailVerified ? (
                                  <Badge className="ml-2 bg-green-500/20 text-green-300 border-green-300/30">
                                    <Check className="h-3 w-3 mr-1" />
                                    Підтверджено
                                  </Badge>
                                ) : user?.email ? (
                                  <Badge className="ml-2 bg-yellow-500/20 text-yellow-300 border-yellow-300/30">
                                    <X className="h-3 w-3 mr-1" />
                                    Не підтверджено
                                  </Badge>
                                ) : null}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  type="email"
                                  className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
                                  placeholder="example@email.com"
                                  data-testid="input-notification-email"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        {profileForm.watch("email") && !user?.isEmailVerified && (
                          <p className="text-sm text-yellow-300">
                            Для отримання email сповіщень підтвердіть адресу у вкладці "Email"
                          </p>
                        )}
                      </div>

                      {/* Notification Preference Selection */}
                      <div className="p-4 bg-white/5 rounded-lg space-y-4">
                        <h3 className="text-lg font-semibold text-white flex items-center">
                          <Bell className="mr-2 h-5 w-5" />
                          Спосіб отримання сповіщень
                        </h3>
                        <p className="text-white/70 text-sm">
                          Виберіть, як ви хочете отримувати інформацію про новинки та акції
                        </p>

                        <FormField
                          control={profileForm.control}
                          name="notificationPreference"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white">Канал сповіщень</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value || "telegram"}>
                                <FormControl>
                                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                                    <SelectValue placeholder="Виберіть спосіб сповіщень" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="telegram">
                                    Тільки Telegram
                                  </SelectItem>
                                  <SelectItem value="email">
                                    Тільки Email
                                  </SelectItem>
                                  <SelectItem value="both">
                                    Email і Telegram
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                              
                              {/* Info messages for each option */}
                              {field.value === "email" && !profileForm.watch("email") && (
                                <p className="text-sm text-yellow-300">
                                  Для email сповіщень потрібно вказати email адресу вище
                                </p>
                              )}
                              {field.value === "both" && !profileForm.watch("email") && (
                                <p className="text-sm text-yellow-300">
                                  Для комбінованих сповіщень потрібно вказати email адресу вище
                                </p>
                              )}
                              {field.value === "telegram" && (
                                <p className="text-sm text-green-300">
                                  Сповіщення будуть надходити через Telegram бот @DREAM_zakbot
                                </p>
                              )}
                            </FormItem>
                          )}
                        />
                      </div>

                      <Button
                        type="submit"
                        disabled={updateProfileMutation.isPending}
                        className="bg-blue-500 hover:bg-blue-600 text-white w-full"
                        data-testid="button-save-notifications"
                      >
                        {updateProfileMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Збереження...
                          </>
                        ) : (
                          "Зберегти налаштування сповіщень"
                        )}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Tab */}
            <TabsContent value="security">
              <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
                <CardHeader>
                  <CardTitle>Безпека акаунту</CardTitle>
                  <CardDescription className="text-white/70">
                    Керуйте паролем та номером телефону вашого акаунту
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                  {/* Phone Number Change Section */}
                  <div className="p-4 bg-white/5 rounded-lg space-y-4">
                    <h3 className="text-lg font-semibold text-white flex items-center">
                      <Phone className="mr-2 h-5 w-5" />
                      Зміна номера телефону
                    </h3>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-white/70 text-sm">Поточний номер:</p>
                        <p className="text-white font-medium">{user.phone || "Не вказано"}</p>
                      </div>
                      <Button
                        onClick={() => setShowPhoneChange(true)}
                        variant="outline"
                        className="border-white/20 text-white hover:bg-white/10"
                        data-testid="button-change-phone"
                      >
                        Змінити номер
                      </Button>
                    </div>

                    {showPhoneChange && (
                      <div className="space-y-4 border-t border-white/20 pt-4">
                        {phoneChangeStep === 'input' && (
                          <div className="space-y-4">
                            <Label className="text-white">Новий номер телефону</Label>
                            <div className="flex space-x-2">
                              <Input
                                value={newPhone}
                                onChange={(e) => setNewPhone(e.target.value)}
                                placeholder="+380..."
                                className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
                                data-testid="input-new-phone"
                              />
                              <Button
                                onClick={() => changePhoneMutation.mutate(newPhone)}
                                disabled={changePhoneMutation.isPending || !newPhone.startsWith('+380')}
                                className="bg-blue-500 hover:bg-blue-600"
                                data-testid="button-request-phone-change"
                              >
                                {changePhoneMutation.isPending ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  "Підтвердити"
                                )}
                              </Button>
                            </div>
                            <p className="text-sm text-white/70">
                              Після зміни номера ви отримаєте повідомлення в Telegram боті @DREAM_zakbot
                            </p>
                          </div>
                        )}

                        {phoneChangeStep === 'verify' && (
                          <div className="space-y-4 text-center">
                            <div className="p-4 bg-blue-500/20 rounded-lg">
                              <h4 className="text-white font-medium">Очікування підтвердження</h4>
                              <p className="text-white/70 text-sm mt-2">
                                Перейдіть у Telegram бот @DREAM_zakbot та поділіться контактом для підтвердження номера {newPhone}
                              </p>
                            </div>
                            <div className="flex items-center justify-center space-x-2">
                              <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
                              <span className="text-white/70">Очікування підтвердження...</span>
                            </div>
                            <Button
                              onClick={() => {
                                setShowPhoneChange(false);
                                setNewPhone("");
                                setPhoneChangeStep('input');
                              }}
                              variant="outline"
                              className="border-white/20 text-white hover:bg-white/10"
                              data-testid="button-cancel-phone-change"
                            >
                              Скасувати
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <Separator className="bg-white/20" />

                  {/* Password Change Section */}
                  <div className="p-4 bg-white/5 rounded-lg space-y-4">
                    <h3 className="text-lg font-semibold text-white flex items-center">
                      <Lock className="mr-2 h-5 w-5" />
                      Зміна пароля
                    </h3>
                    <p className="text-white/70 text-sm">
                      Оновіть свій пароль для безпеки акаунту
                    </p>
                    
                    <Form {...passwordForm}>
                      <form onSubmit={passwordForm.handleSubmit((data) => changePasswordMutation.mutate(data))} className="space-y-4">
                      <FormField
                        control={passwordForm.control}
                        name="currentPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">Поточний пароль</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="password"
                                className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
                                placeholder="Введіть поточний пароль"
                                data-testid="input-current-password"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={passwordForm.control}
                        name="newPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">Новий пароль</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="password"
                                className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
                                placeholder="Введіть новий пароль"
                                data-testid="input-new-password"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={passwordForm.control}
                        name="confirmNewPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">Підтвердіть новий пароль</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="password"
                                className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
                                placeholder="Повторіть новий пароль"
                                data-testid="input-confirm-password"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button
                        type="submit"
                        disabled={changePasswordMutation.isPending}
                        className="bg-red-500 hover:bg-red-600 text-white"
                        data-testid="button-change-password"
                      >
                        {changePasswordMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Зміна...
                          </>
                        ) : (
                          "Змінити пароль"
                        )}
                        </Button>
                      </form>
                    </Form>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}