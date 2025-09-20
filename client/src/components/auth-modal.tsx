import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Card } from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { LogIn, Mail, Phone, Shield, ArrowLeft } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { loginSchema, registerSchema, verifyCodeSchema, type LoginData, type RegisterData, type VerifyCodeData } from "@shared/schema";

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type AuthMode = 'choice' | 'login' | 'register' | 'verify';

export function AuthModal({ open, onOpenChange }: AuthModalProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [authMode, setAuthMode] = useState<AuthMode>('choice');
  const [pendingUserId, setPendingUserId] = useState<string>('');
  const [verificationData, setVerificationData] = useState<{ userId: string; type: 'email' | 'phone' } | null>(null);
  const [registerData, setRegisterData] = useState<RegisterData | null>(null);
  const [pollingPhone, setPollingPhone] = useState<string | null>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const loginForm = useForm<LoginData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      phone: '',
      password: '',
    },
  });

  const registerForm = useForm<RegisterData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      phone: '',
      password: '',
      confirmPassword: '',
      firstName: '',
      lastName: '',
    },
  });

  const verifyForm = useForm<VerifyCodeData>({
    resolver: zodResolver(verifyCodeSchema),
    defaultValues: {
      code: '',
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginData) => {
      const res = await apiRequest('POST', '/api/auth/login', data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      toast({ title: "Успішно увійшли в систему" });
      onOpenChange(false);
      setAuthMode('choice');
    },
    onError: (error: Error) => {
      toast({
        title: "Помилка входу",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterData) => {
      const res = await apiRequest('POST', '/api/auth/register', data);
      return res.json();
    },
    onSuccess: (data) => {
      const formData = registerForm.getValues();
      setPendingUserId(data.userId);
      setVerificationData({ userId: data.userId, type: data.type });
      setRegisterData(formData);
      setAuthMode('verify');
      
      // Start polling for verification if it's a phone number
      const phoneNumber = formData.phone;
      if (phoneNumber && phoneNumber.startsWith('+380')) {
        setPollingPhone(phoneNumber);
        startVerificationPolling(phoneNumber);
      }
      
      toast({ 
        title: "Код надіслано", 
        description: data.type === 'email' ? 'Перевірте електронну пошту' : 'Перейдіть до Telegram бота для підтвердження'
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Помилка реєстрації",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (data: VerifyCodeData) => {
      const res = await apiRequest('POST', '/api/auth/verify', {
        userId: pendingUserId,
        code: data.code,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      toast({ title: "Аккаунт підтверджено" });
      onOpenChange(false);
      setAuthMode('choice');
    },
    onError: (error: Error) => {
      toast({
        title: "Помилка підтвердження",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resendCodeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/auth/resend-code', {
        userId: pendingUserId,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Код надіслано повторно" });
    },
    onError: (error: Error) => {
      toast({
        title: "Помилка",
        description: error.message,
        variant: "destructive",
      });
    },
  });


  // Polling for Telegram verification
  const startVerificationPolling = (phone: string) => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }
    
    pollingIntervalRef.current = setInterval(async () => {
      try {
        const res = await apiRequest('GET', `/api/telegram/verification-status/${encodeURIComponent(phone)}`);
        const data = await res.json();
        
        if (data.verified && data.user) {
          // User was verified through Telegram
          clearInterval(pollingIntervalRef.current!);
          setPollingPhone(null);
          
          queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
          toast({ title: "✅ Верифікація успішна через Telegram!" });
          onOpenChange(false);
          setAuthMode('choice');
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 2000); // Check every 2 seconds
  };

  const stopVerificationPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    setPollingPhone(null);
  };

  // Cleanup polling on unmount or modal close
  useEffect(() => {
    if (!open) {
      stopVerificationPolling();
    }
    return () => stopVerificationPolling();
  }, [open]);

  const renderChoice = () => (
    <div className="space-y-6">
      <div className="text-center">
        <DialogTitle className="text-2xl font-bold text-primary mb-2">
          Вітаємо в Dream!
        </DialogTitle>
        <p className="text-gray-600">
          Увійдіть або створіть новий акаунт
        </p>
      </div>

      <div className="space-y-4">
        <Button 
          onClick={() => setAuthMode('login')}
          size="lg"
          className="w-full bg-primary hover:bg-primary/90"
        >
          <LogIn className="mr-2 h-5 w-5" />
          Увійти в акаунт
        </Button>

        <Button 
          onClick={() => setAuthMode('register')}
          variant="outline"
          size="lg"
          className="w-full"
        >
          Створити новий акаунт
        </Button>
      </div>

      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
        <h3 className="font-semibold text-orange-800 mb-2 flex items-center">
          <Shield className="mr-2 h-4 w-4" />
          Переваги з акаунтом:
        </h3>
        <ul className="text-sm text-orange-700 space-y-1">
          <li>• Швидке оформлення замовлень</li>
          <li>• Збереження улюблених товарів</li>
          <li>• Історія покупок</li>
          <li>• Персональні знижки</li>
        </ul>
      </div>
    </div>
  );

  const renderLogin = () => (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setAuthMode('choice')}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <DialogTitle className="text-xl font-bold">
          Вхід в акаунт
        </DialogTitle>
      </div>

      <Form {...loginForm}>
        <form onSubmit={loginForm.handleSubmit((data) => loginMutation.mutate(data))} className="space-y-4">
          <FormField
            control={loginForm.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Номер телефону</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="+380123456789"
                    value={field.value || '+380'}
                    onChange={(e) => {
                      let value = e.target.value;
                      // Ensure it always starts with +380
                      if (!value.startsWith('+380')) {
                        value = '+380' + value.replace(/^\+?380?/, '');
                      }
                      // Limit to numbers after +380 and max length
                      const numberPart = value.slice(4).replace(/\D/g, '');
                      if (numberPart.length <= 9) {
                        field.onChange('+380' + numberPart);
                      }
                    }}
                    onFocus={() => {
                      if (!field.value || field.value === '') {
                        field.onChange('+380');
                      }
                    }}
                    disabled={loginMutation.isPending}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={loginForm.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Пароль</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="password"
                    placeholder="Введіть пароль"
                    disabled={loginMutation.isPending}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button 
            type="submit" 
            className="w-full" 
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? "Вхід..." : "Увійти"}
          </Button>
        </form>
      </Form>
    </div>
  );

  const renderRegister = () => (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setAuthMode('choice')}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <DialogTitle className="text-xl font-bold">
          Створення акаунта
        </DialogTitle>
      </div>

      <Form {...registerForm}>
        <form onSubmit={registerForm.handleSubmit((data) => registerMutation.mutate(data))} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={registerForm.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ім'я</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Ваше ім'я"
                      disabled={registerMutation.isPending}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={registerForm.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Прізвище</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Ваше прізвище"
                      disabled={registerMutation.isPending}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={registerForm.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Номер телефону</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="+380123456789"
                    value={field.value || '+380'}
                    onChange={(e) => {
                      let value = e.target.value;
                      // Ensure it always starts with +380
                      if (!value.startsWith('+380')) {
                        value = '+380' + value.replace(/^\+?380?/, '');
                      }
                      // Limit to numbers after +380 and max length
                      const numberPart = value.slice(4).replace(/\D/g, '');
                      if (numberPart.length <= 9) {
                        field.onChange('+380' + numberPart);
                      }
                    }}
                    onFocus={() => {
                      if (!field.value || field.value === '') {
                        field.onChange('+380');
                      }
                    }}
                    disabled={registerMutation.isPending}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={registerForm.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Пароль</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="password"
                    placeholder="Мінімум 6 символів"
                    disabled={registerMutation.isPending}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={registerForm.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Підтвердження пароля</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="password"
                    placeholder="Повторіть пароль"
                    disabled={registerMutation.isPending}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button 
            type="submit" 
            className="w-full" 
            disabled={registerMutation.isPending}
          >
            {registerMutation.isPending ? "Реєстрація..." : "Створити акаунт"}
          </Button>
        </form>
      </Form>
    </div>
  );

  const renderVerify = () => (
    <div className="space-y-6">
      <div className="text-center">
        <DialogTitle className="text-xl font-bold mb-2">
          Підтвердження акаунта
        </DialogTitle>
        {verificationData?.type === 'phone' ? (
          <div className="space-y-3">
            <p className="text-gray-600">
              Для підтвердження номеру телефону перейдіть до нашого Telegram бота:
            </p>
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <p className="font-semibold text-blue-700 dark:text-blue-300 mb-2">
                @DREAM_zakbot
              </p>
              <p className="text-sm text-gray-600 mb-2">
                1. Натисніть /start у Telegram боті
              </p>
              <p className="text-sm text-gray-600 mb-2">
                2. Натисніть кнопку "📱 Поділитися номером телефону"
              </p>
              <p className="text-xs text-gray-500 mt-2">
                ✅ Автоматична верифікація - не потрібно вводити коди вручну!
              </p>
            </div>
            <Button 
              onClick={() => window.open('https://t.me/DREAM_zakbot', '_blank')}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white"
            >
              Відкрити Telegram бот
            </Button>
            {pollingPhone && (
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3 mt-3">
                <p className="text-sm text-green-700 dark:text-green-300 flex items-center">
                  <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
                  Очікуємо підтвердження через Telegram...
                </p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-gray-600">
            Введіть 6-значний код, що був надісланий на email
          </p>
        )}
      </div>

      <Form {...verifyForm}>
        <form onSubmit={verifyForm.handleSubmit((data) => verifyMutation.mutate(data))} className="space-y-4">
          <FormField
            control={verifyForm.control}
            name="code"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Код підтвердження</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="123456"
                    className="text-center text-2xl tracking-widest"
                    maxLength={6}
                    disabled={verifyMutation.isPending}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button 
            type="submit" 
            className="w-full" 
            disabled={verifyMutation.isPending}
          >
            {verifyMutation.isPending ? "Підтвердження..." : "Підтвердити"}
          </Button>
        </form>
      </Form>

      <div className="text-center">
        <Button
          variant="ghost"
          onClick={() => resendCodeMutation.mutate()}
          disabled={resendCodeMutation.isPending}
        >
          {resendCodeMutation.isPending ? "Надсилання..." : "Надіслати код повторно"}
        </Button>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="sr-only">
          <DialogTitle>Авторизація</DialogTitle>
        </DialogHeader>
        
        {authMode === 'choice' && renderChoice()}
        {authMode === 'login' && renderLogin()}
        {authMode === 'register' && renderRegister()}
        {authMode === 'verify' && renderVerify()}
      </DialogContent>
    </Dialog>
  );
}