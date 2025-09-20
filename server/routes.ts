import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, isAdminMiddleware } from "./auth";
import { 
  insertOrderSchema, 
  insertProductLikeSchema,
  insertCategorySchema,
  insertProductSchema,
  insertCategoryTranslationSchema,
  insertProductTranslationSchema,
  updateProfileSchema,
  emailVerificationSchema,
  changePasswordSchema
} from "@shared/schema";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { z } from "zod";
import multer from "multer";
import bcrypt from "bcrypt";
import nodemailer from "nodemailer";
import { emailService } from "./emailService";

// Utility function to generate URL-friendly slugs
function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    // Replace Cyrillic characters with Latin
    .replace(/а/g, 'a').replace(/б/g, 'b').replace(/в/g, 'v').replace(/г/g, 'g')
    .replace(/д/g, 'd').replace(/е/g, 'e').replace(/ё/g, 'yo').replace(/ж/g, 'zh')
    .replace(/з/g, 'z').replace(/и/g, 'i').replace(/й/g, 'y').replace(/к/g, 'k')
    .replace(/л/g, 'l').replace(/м/g, 'm').replace(/н/g, 'n').replace(/о/g, 'o')
    .replace(/п/g, 'p').replace(/р/g, 'r').replace(/с/g, 's').replace(/т/g, 't')
    .replace(/у/g, 'u').replace(/ф/g, 'f').replace(/х/g, 'kh').replace(/ц/g, 'ts')
    .replace(/ч/g, 'ch').replace(/ш/g, 'sh').replace(/щ/g, 'sch').replace(/ъ/g, '')
    .replace(/ы/g, 'y').replace(/ь/g, '').replace(/э/g, 'e').replace(/ю/g, 'yu')
    .replace(/я/g, 'ya')
    // Ukrainian specific
    .replace(/і/g, 'i').replace(/ї/g, 'yi').replace(/є/g, 'ye').replace(/ґ/g, 'g')
    // Remove special characters and replace spaces with hyphens
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

// Telegram Bot configuration
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || process.env.TELEGRAM_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || process.env.TELEGRAM_CHAT;

async function sendTelegramNotification(order: any) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    console.warn("Telegram configuration missing. Order notification not sent.");
    return;
  }

  const message = `🛒 *New Order Received*

👤 Customer: ${order.customerName}
📞 Phone: ${order.customerPhone}
💬 Comment: ${order.customerComment || 'No comment'}
🆔 Order ID: ${order.id}
📅 Date: ${new Date(order.createdAt).toLocaleString()}`;

  try {
    const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: message,
        parse_mode: 'Markdown',
      }),
    });

    if (!response.ok) {
      throw new Error(`Telegram API error: ${response.statusText}`);
    }

    console.log('Telegram notification sent successfully');
  } catch (error) {
    console.error('Failed to send Telegram notification:', error);
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      res.json(req.user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Get user's liked products
  app.get('/api/users/liked-products', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const language = req.query.lang as string;
      const likedProducts = await storage.getUserLikedProducts(userId, language);
      res.json(likedProducts);
    } catch (error) {
      console.error("Error fetching liked products:", error);
      res.status(500).json({ message: "Failed to fetch liked products" });
    }
  });

  // Profile management routes
  app.patch('/api/auth/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const validatedData = updateProfileSchema.parse(req.body);
      
      const updatedUser = await storage.updateUserProfile(userId, validatedData);
      res.json(updatedUser);
    } catch (error: any) {
      console.error("Error updating profile:", error);
      res.status(400).json({ message: error.message || "Failed to update profile" });
    }
  });

  app.patch('/api/auth/change-password', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
      
      // Verify current password
      const user = await storage.getUser(userId);
      if (!user || !user.password) {
        return res.status(400).json({ message: "Користувач не знайдений" });
      }

      // Hash new password
      const isValidPassword = await bcrypt.compare(currentPassword, user.password);
      
      if (!isValidPassword) {
        return res.status(400).json({ message: "Неправильний поточний пароль" });
      }

      const newPasswordHash = await bcrypt.hash(newPassword, 10);
      const updatedUser = await storage.updateUserPassword(userId, newPasswordHash);
      
      res.json({ message: "Пароль успішно змінено" });
    } catch (error: any) {
      console.error("Error changing password:", error);
      res.status(400).json({ message: error.message || "Failed to change password" });
    }
  });

  app.post('/api/auth/send-email-verification', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { email } = emailVerificationSchema.parse(req.body);
      
      const code = await storage.generateEmailVerificationCode(userId, email);
      
      // Send actual email
      const emailSent = await emailService.sendVerificationCode(email, code);
      
      if (!emailSent) {
        return res.status(500).json({ message: "Помилка надсилання email" });
      }
      
      res.json({ message: "Код підтвердження надіслано на email" });
    } catch (error: any) {
      console.error("Error sending email verification:", error);
      res.status(400).json({ message: error.message || "Failed to send verification" });
    }
  });

  app.post('/api/auth/verify-email', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { code } = req.body;
      
      const isValid = await storage.verifyEmailCode(userId, code);
      
      if (!isValid) {
        return res.status(400).json({ message: "Невірний або застарілий код" });
      }
      
      res.json({ message: "Email успішно підтверджено" });
    } catch (error: any) {
      console.error("Error verifying email:", error);
      res.status(400).json({ message: error.message || "Failed to verify email" });
    }
  });

  // Phone change request endpoint
  app.post('/api/auth/request-phone-change', isAuthenticated, async (req: any, res) => {
    try {
      const { newPhone } = req.body;
      if (!newPhone || !newPhone.startsWith('+380')) {
        return res.status(400).json({ message: "Некоректний номер телефону" });
      }

      // Check if phone is already in use
      const existingUser = await storage.getUserByEmailOrPhone(newPhone);
      if (existingUser && existingUser.id !== req.user.id) {
        return res.status(400).json({ message: "Цей номер телефону вже використовується" });
      }

      // Create Telegram verification entry
      const verificationCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      await storage.createTelegramVerification(newPhone, verificationCode);

      res.json({ 
        message: "Запит на зміну номера створено. Підтвердіть номер через Telegram бот @DREAM_zakbot",
        phone: newPhone
      });
    } catch (error: any) {
      console.error("Error requesting phone change:", error);
      res.status(500).json({ message: "Помилка створення запиту на зміну номера" });
    }
  });

  // Avatar upload configuration
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: (req, file, cb) => {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed'));
      }
    },
  });

  // Avatar upload endpoint
  app.post('/api/upload/avatar', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const userId = req.user.id;
      const file = req.file;
      
      // Generate unique filename
      const timestamp = Date.now();
      const originalName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '');
      const fileName = `avatars/${userId}-${timestamp}-${originalName}`;

      // Upload to object storage
      const objectStorage = new ObjectStorageService();
      const uploadResult = await objectStorage.uploadFile(fileName, file.buffer, file.mimetype);
      
      if (!uploadResult.success || !uploadResult.url) {
        throw new Error('Failed to upload avatar to storage');
      }

      // Convert storage URL to public URL
      const publicUrl = uploadResult.url.replace('/private-objects/', '/public-objects/');
      
      // Update user profile with new avatar URL
      const updatedUser = await storage.updateUserProfile(userId, { 
        profileImageUrl: publicUrl 
      });

      res.json({ 
        success: true, 
        url: publicUrl,
        message: "Аватарка успішно завантажена" 
      });
    } catch (error: any) {
      console.error("Error uploading avatar:", error);
      res.status(500).json({ 
        success: false, 
        message: error.message || "Failed to upload avatar" 
      });
    }
  });

  // Public API routes

  // Categories
  app.get('/api/categories', async (req, res) => {
    try {
      const language = req.query.lang as string;
      const categories = await storage.getCategories(language);
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  app.get('/api/categories/:slug', async (req, res) => {
    try {
      const { slug } = req.params;
      const language = req.query.lang as string;
      const category = await storage.getCategoryBySlug(slug, language);
      
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      
      res.json(category);
    } catch (error) {
      console.error("Error fetching category:", error);
      res.status(500).json({ message: "Failed to fetch category" });
    }
  });

  // Products
  app.get('/api/products', async (req, res) => {
    try {
      const {
        categoryId,
        language,
        featured,
        search,
        limit = "20",
        offset = "0"
      } = req.query;

      // Debug logging
      console.log('🔍 API /products Debug:', {
        query: req.query,
        categoryId,
        language,
        featured,
        featuredBoolean: featured === "true",
        search,
        limit,
        offset
      });

      const options = {
        categoryId: categoryId as string,
        language: language as string,
        featured: featured === "true",
        search: search as string,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      };

      const result = await storage.getProducts(options);
      
      console.log('📤 API Response:', {
        productsCount: result.products?.length || 0,
        total: result.total,
        firstProduct: result.products?.[0]?.translations?.[0]?.name || 'none'
      });
      
      res.json(result);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get('/api/products/:slug', async (req, res) => {
    try {
      const { slug } = req.params;
      const language = req.query.lang as string;
      const product = await storage.getProductBySlug(slug, language);
      
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      res.json(product);
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  // Product likes (authenticated)
  app.post('/api/products/:id/like', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id;
      const { id: productId } = req.params;

      const result = await storage.toggleProductLike(userId, productId);
      res.json(result);
    } catch (error) {
      console.error("Error toggling product like:", error);
      res.status(500).json({ message: "Failed to toggle product like" });
    }
  });

  app.get('/api/users/liked-products', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id;
      const language = req.query.lang as string;
      const products = await storage.getUserLikedProducts(userId, language);
      res.json(products);
    } catch (error) {
      console.error("Error fetching liked products:", error);
      res.status(500).json({ message: "Failed to fetch liked products" });
    }
  });

  // Cart routes
  app.get('/api/cart', async (req: any, res) => {
    try {
      const sessionId = req.sessionID;
      const userId = req.user?.id;
      
      const cartItems = await storage.getCartItems(sessionId, userId);
      res.json(cartItems);
    } catch (error) {
      console.error("Error fetching cart:", error);
      res.status(500).json({ message: "Failed to fetch cart" });
    }
  });

  app.post('/api/cart', async (req: any, res) => {
    try {
      const sessionId = req.sessionID;
      const userId = req.user?.id;
      const { productId, packageSize, quantity = 1 } = req.body;
      
      const cartItem = await storage.addToCart({
        sessionId,
        userId,
        productId,
        packageSize,
        quantity
      });
      
      res.json(cartItem);
    } catch (error) {
      console.error("Error adding to cart:", error);
      res.status(500).json({ message: "Failed to add to cart" });
    }
  });

  app.put('/api/cart/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { quantity } = req.body;
      
      const cartItem = await storage.updateCartItem(id, quantity);
      res.json(cartItem);
    } catch (error) {
      console.error("Error updating cart item:", error);
      res.status(500).json({ message: "Failed to update cart item" });
    }
  });

  app.delete('/api/cart/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await storage.removeFromCart(id);
      res.json({ message: "Item removed from cart" });
    } catch (error) {
      console.error("Error removing from cart:", error);
      res.status(500).json({ message: "Failed to remove from cart" });
    }
  });

  app.delete('/api/cart', async (req: any, res) => {
    try {
      const sessionId = req.sessionID;
      const userId = req.user?.id;
      
      await storage.clearCart(sessionId, userId);
      res.json({ message: "Cart cleared" });
    } catch (error) {
      console.error("Error clearing cart:", error);
      res.status(500).json({ message: "Failed to clear cart" });
    }
  });

  // Object Storage Routes
  app.get("/public-objects/:filePath(*)", async (req, res) => {
    const filePath = req.params.filePath;
    const objectStorageService = new ObjectStorageService();
    try {
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        return res.status(404).json({ error: "File not found" });
      }
      objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error("Error searching for public object:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/objects/upload", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const uploadURL = await objectStorageService.getPublicObjectUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // Convert private storage URLs to public URLs
  app.post("/api/objects/convert-to-public", async (req, res) => {
    try {
      const { privateUrl } = req.body;
      if (!privateUrl || !privateUrl.includes("storage.googleapis.com")) {
        return res.status(400).json({ error: "Invalid URL" });
      }

      // Extract the filename from private URL
      const url = new URL(privateUrl);
      const pathParts = url.pathname.split('/');
      const filename = pathParts[pathParts.length - 1];
      
      // Create public URL using the current domain
      const publicUrl = `/public-objects/uploads/${filename}`;
      
      res.json({ publicUrl });
    } catch (error) {
      console.error("Error converting URL:", error);
      res.status(500).json({ error: "Failed to convert URL" });
    }
  });

  // Orders
  app.post('/api/orders', async (req, res) => {
    try {
      const orderData = insertOrderSchema.parse(req.body);
      const order = await storage.createOrder(orderData);
      
      // Send Telegram notification
      await sendTelegramNotification(order);
      
      res.json(order);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid order data", errors: error.errors });
      }
      console.error("Error creating order:", error);
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  // Admin routes (protected)
  app.get('/api/admin/orders', isAuthenticated, async (req: any, res) => {
    try {
      if (req.user?.role !== 'admin' && req.user?.role !== 'editor') {
        return res.status(403).json({ message: "Access denied" });
      }

      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;
      
      const result = await storage.getOrders(limit, offset);
      res.json(result);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.put('/api/admin/orders/:id/status', isAdminMiddleware, async (req: any, res) => {
    try {

      const { id } = req.params;
      const { status } = req.body;
      
      const order = await storage.updateOrderStatus(id, status);
      res.json(order);
    } catch (error) {
      console.error("Error updating order status:", error);
      res.status(500).json({ message: "Failed to update order status" });
    }
  });

  // Admin category management
  app.post('/api/admin/categories', isAdminMiddleware, async (req: any, res) => {
    try {

      const { category, translations } = req.body;
      
      console.log('Received category data:', JSON.stringify({ category, translations }, null, 2));
      
      // Auto-generate slug from Ukrainian translation name
      let slug = category.slug;
      if (!slug && translations?.length > 0) {
        const uaTranslation = translations.find((t: any) => t.language === 'ua') || translations[0];
        slug = generateSlug(uaTranslation.name);
        console.log('Generated slug:', slug, 'from name:', uaTranslation.name);
      }
      
      const categoryWithSlug = { ...category, slug };
      console.log('Category with slug:', categoryWithSlug);
      
      const categoryData = insertCategorySchema.parse(categoryWithSlug);
      const translationsData = translations.map((t: any) => insertCategoryTranslationSchema.parse(t));
      
      const newCategory = await storage.createCategory(categoryData, translationsData);
      res.json(newCategory);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error("Zod validation error:", error.errors);
        return res.status(400).json({ message: "Invalid category data", errors: error.errors });
      }
      console.error("Error creating category:", error);
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  app.put('/api/admin/categories/:id', isAdminMiddleware, async (req: any, res) => {
    try {

      const { id } = req.params;
      const { category, translations } = req.body;
      const translationsData = translations.map((t: any) => insertCategoryTranslationSchema.parse(t));
      
      const updatedCategory = await storage.updateCategory(id, category, translationsData);
      res.json(updatedCategory);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid category data", errors: error.errors });
      }
      console.error("Error updating category:", error);
      res.status(500).json({ message: "Failed to update category" });
    }
  });

  app.delete('/api/admin/categories/:id', isAdminMiddleware, async (req: any, res) => {
    try {

      const { id } = req.params;
      await storage.deleteCategory(id);
      res.json({ message: "Category deleted successfully" });
    } catch (error) {
      console.error("Error deleting category:", error);
      res.status(500).json({ message: "Failed to delete category" });
    }
  });

  // Admin product management
  app.post('/api/admin/products', isAdminMiddleware, async (req: any, res) => {
    try {

      const { product, translations } = req.body;
      
      // Auto-generate slug if not provided
      if (!product.slug && translations?.length > 0) {
        const firstTranslation = translations[0];
        product.slug = generateSlug(firstTranslation.name);
      }
      
      const productWithSlug = { ...product, slug: product.slug };
      const productData = insertProductSchema.parse(productWithSlug);
      const translationsData = translations.map((t: any) => insertProductTranslationSchema.parse(t));
      
      const newProduct = await storage.createProduct(productData, translationsData);
      res.json(newProduct);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error("=== VALIDATION ERRORS ===");
        console.error(JSON.stringify(error.errors, null, 2));
        error.errors.forEach((err, index) => {
          console.error(`Error ${index + 1}:`, {
            path: err.path,
            message: err.message,
            code: err.code,
            received: (err as any).received
          });
        });
        console.error("=========================");
        return res.status(400).json({ message: "Invalid product data", errors: error.errors });
      }
      console.error("Error creating product:", error);
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  app.put('/api/admin/products/:id', isAdminMiddleware, async (req: any, res) => {
    try {

      const { id } = req.params;
      const { product, translations } = req.body;
      const translationsData = translations.map((t: any) => insertProductTranslationSchema.parse(t));
      
      const updatedProduct = await storage.updateProduct(id, product, translationsData);
      res.json(updatedProduct);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid product data", errors: error.errors });
      }
      console.error("Error updating product:", error);
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  app.delete('/api/admin/products/:id', isAdminMiddleware, async (req: any, res) => {
    try {

      const { id } = req.params;
      await storage.deleteProduct(id);
      res.json({ message: "Product deleted successfully" });
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  app.put('/api/admin/products/:id/featured', isAdminMiddleware, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { isFeatured } = req.body;
      
      await storage.updateProductFeatured(id, isFeatured);
      res.json({ message: "Product featured status updated successfully" });
    } catch (error) {
      console.error("Error updating featured status:", error);
      res.status(500).json({ message: "Failed to update featured status" });
    }
  });

  // Additional Telegram verification endpoints for contact sharing
  app.get('/api/telegram/check-phone/:phone', async (req, res) => {
    try {
      const { phone } = req.params;
      const user = await storage.getUserByPhone(phone);
      
      if (user && !user.isVerified) {
        res.json({ success: true, message: 'Користувач знайдений, можна верифікувати' });
      } else if (user && user.isVerified) {
        res.json({ success: false, message: 'Користувач вже верифікований' });
      } else {
        res.json({ success: false, message: 'Користувач не знайдений' });
      }
    } catch (error) {
      console.error('Error checking phone:', error);
      res.status(500).json({ success: false, message: 'Помилка сервера' });
    }
  });

  app.post('/api/telegram/verify-contact', async (req, res) => {
    try {
      const { phone, telegramId, telegramUsername } = req.body;
      
      // Check if this is a phone change request (look for pending verification)
      const verification = await storage.getTelegramVerification(phone, '');
      
      if (verification) {
        // This is a phone change request - find the user who requested it
        // For now, we'll update based on telegram ID or existing unverified user
        const existingUser = await storage.getUserByPhone(phone);
        
        if (!existingUser) {
          // Check for any user with matching telegram ID (phone change scenario)
          const allUsers = await storage.getAllUsers();
          const userByTelegram = allUsers?.find((u: any) => u.telegramId === telegramId);
          
          if (userByTelegram) {
            // Update user's phone number
            const updatedUser = await storage.updateUserProfile(userByTelegram.id, {
              phone: phone,
              telegramId: telegramId,
              telegramUsername: telegramUsername || userByTelegram.telegramUsername
            });
            
            // Clean up verification
            await storage.cleanupTelegramVerifications(phone);
            
            return res.json({ 
              success: true, 
              message: 'Номер телефону успішно змінено та підтверджено',
              user: updatedUser 
            });
          }
        }
      }
      
      // Original verification logic for new registrations
      const user = await storage.getUserByPhone(phone);
      if (!user) {
        return res.json({ success: false, message: 'Користувач не знайдений' });
      }
      
      if (user.isVerified) {
        return res.json({ success: false, message: 'Користувач вже верифікований' });
      }

      // Verify user with Telegram data
      const result = await storage.verifyUserWithTelegram(phone, telegramId, telegramUsername);
      if (result) {
        // Clean up any pending verifications
        await storage.cleanupTelegramVerifications(phone);
        
        // Auto-login the verified user by creating a session
        req.login(result, (err) => {
          if (err) {
            console.error('Auto-login error:', err);
            return res.json({ success: true, message: 'Верифікація успішна, але автологін не вдався', user: result });
          }
          res.json({ success: true, message: 'Верифікація успішна через контакт', user: result, autoLogin: true });
        });
      } else {
        res.json({ success: false, message: 'Помилка верифікації' });
      }
    } catch (error) {
      console.error('Error verifying contact:', error);
      res.status(500).json({ success: false, message: 'Помилка сервера' });
    }
  });

  // Check verification status by phone
  app.get('/api/telegram/verification-status/:phone', async (req, res) => {
    try {
      const { phone } = req.params;
      const user = await storage.getUserByPhone(phone);
      
      if (user && user.isVerified) {
        // Auto-login if verified but not authenticated
        if (!req.isAuthenticated()) {
          req.login(user, (err) => {
            if (err) {
              console.error('Auto-login error during status check:', err);
              return res.json({ verified: true, user, autoLogin: false });
            }
            res.json({ verified: true, user, autoLogin: true });
          });
        } else {
          res.json({ verified: true, user, autoLogin: true });
        }
      } else {
        res.json({ verified: false });
      }
    } catch (error) {
      console.error('Error checking verification status:', error);
      res.status(500).json({ verified: false, error: 'Помилка сервера' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
