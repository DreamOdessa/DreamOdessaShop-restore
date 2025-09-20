import {
  users,
  categories,
  categoryTranslations,
  products,
  productTranslations,
  productLikes,
  cartItems,
  orders,
  telegramVerifications,
  type User,
  type UpsertUser,
  type Category,
  type InsertCategory,
  type CategoryTranslation,
  type InsertCategoryTranslation,
  type Product,
  type InsertProduct,
  type ProductTranslation,
  type InsertProductTranslation,
  type ProductLike,
  type InsertProductLike,
  type CartItem,
  type InsertCartItem,
  type Order,
  type InsertOrder,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, and, ilike, sql, count } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmailOrPhone(emailOrPhone: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: Partial<User>): Promise<User>;
  verifyUser(id: string): Promise<User>;
  updateVerificationCode(id: string, code: string, expiry: Date): Promise<User>;
  updateUserProfile(id: string, updates: Partial<User>): Promise<User>;
  updateUserPassword(id: string, passwordHash: string): Promise<User>;
  generateEmailVerificationCode(id: string, email: string): Promise<string>;
  verifyEmailCode(id: string, code: string): Promise<boolean>;
  
  // Telegram verification operations
  createTelegramVerification(phone: string, code: string): Promise<void>;
  getTelegramVerification(phone: string, code: string): Promise<any>;
  verifyTelegramCode(phone: string, code: string, telegramId: string): Promise<boolean>;
  linkTelegramToUser(userId: string, telegramId: string, telegramUsername?: string): Promise<User>;
  verifyUserWithTelegram(phone: string, telegramId: string, telegramUsername?: string): Promise<User | null>;

  // Category operations
  getCategories(language?: string): Promise<(Category & { translations?: CategoryTranslation[] })[]>;
  getCategoryBySlug(slug: string, language?: string): Promise<(Category & { translations?: CategoryTranslation[] }) | undefined>;
  createCategory(category: InsertCategory, translations: InsertCategoryTranslation[]): Promise<Category>;
  updateCategory(id: string, category: Partial<InsertCategory>, translations: InsertCategoryTranslation[]): Promise<Category>;
  deleteCategory(id: string): Promise<void>;

  // Product operations
  getProducts(options?: {
    categoryId?: string;
    language?: string;
    featured?: boolean;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ products: (Product & { translations?: ProductTranslation[]; category?: Category })[], total: number }>;
  getProductBySlug(slug: string, language?: string): Promise<(Product & { translations?: ProductTranslation[]; category?: Category }) | undefined>;
  createProduct(product: InsertProduct, translations: InsertProductTranslation[]): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct>, translations: InsertProductTranslation[]): Promise<Product>;
  updateProductFeatured(id: string, isFeatured: boolean): Promise<void>;
  deleteProduct(id: string): Promise<void>;

  // Like operations
  toggleProductLike(userId: string, productId: string): Promise<{ liked: boolean; likesCount: number }>;
  getUserLikedProducts(userId: string, language?: string): Promise<(Product & { translations?: ProductTranslation[] })[]>;

  // Cart operations
  getCartItems(sessionId: string, userId?: string): Promise<(CartItem & { product?: Product & { translations?: ProductTranslation[] } })[]>;
  addToCart(data: { sessionId: string; userId?: string; productId: string; packageSize: string; quantity: number }): Promise<CartItem>;
  updateCartItem(id: string, quantity: number): Promise<CartItem>;
  removeFromCart(id: string): Promise<void>;
  clearCart(sessionId: string, userId?: string): Promise<void>;

  // Order operations
  createOrder(order: InsertOrder): Promise<Order>;
  getOrders(limit?: number, offset?: number): Promise<{ orders: Order[], total: number }>;
  updateOrderStatus(id: string, status: string): Promise<Order>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmailOrPhone(emailOrPhone: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(
        emailOrPhone.includes('@') 
          ? eq(users.email, emailOrPhone)
          : eq(users.phone, emailOrPhone)
      );
    return user;
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.googleId, googleId));
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    const allUsers = await db.select().from(users);
    return allUsers;
  }

  async createUser(userData: Partial<User>): Promise<User> {
    // Use UUID for user id to match DB schema
    const { randomUUID } = await import('crypto');
    const id = randomUUID();
    const [user] = await db
      .insert(users)
      .values({
        ...userData,
        id,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any)
      .returning();
    return user;
  }

  async verifyUser(id: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        isVerified: true,
        verificationCode: null,
        verificationExpiry: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateVerificationCode(id: string, code: string, expiry: Date): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        verificationCode: code,
        verificationExpiry: expiry,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Telegram verification operations
  async createTelegramVerification(phone: string, code: string): Promise<void> {
    const id = Math.random().toString(36).substring(2, 15);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now
    
    await db.insert(telegramVerifications).values({
      id,
      phone,
      code,
      expiresAt,
      createdAt: new Date()
    });
  }

  async getTelegramVerification(phone: string, code: string): Promise<any> {
    const [verification] = await db
      .select()
      .from(telegramVerifications)
      .where(and(
        eq(telegramVerifications.phone, phone),
        eq(telegramVerifications.code, code),
        eq(telegramVerifications.verified, false)
      ));
    return verification;
  }

  async verifyTelegramCode(phone: string, code: string, telegramId: string): Promise<boolean> {
    const verification = await this.getTelegramVerification(phone, code);
    if (!verification || verification.expiresAt < new Date()) {
      return false;
    }

    // Mark as verified and link Telegram ID
    await db
      .update(telegramVerifications)
      .set({ verified: true, telegramId })
      .where(eq(telegramVerifications.id, verification.id));

    return true;
  }

  async linkTelegramToUser(userId: string, telegramId: string, telegramUsername?: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        telegramId, 
        telegramUsername,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }



  // Category operations
  async getCategories(language?: string): Promise<(Category & { translations?: CategoryTranslation[] })[]> {
    const categoriesData = await db
      .select()
      .from(categories)
      .leftJoin(categoryTranslations, eq(categories.id, categoryTranslations.categoryId))
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder));

    const groupedCategories = categoriesData.reduce((acc, row) => {
      const category = row.categories;
      const translation = row.category_translations;

      if (!acc[category.id]) {
        acc[category.id] = { ...category, translations: [] };
      }

      if (translation) {
        acc[category.id].translations!.push(translation);
      }

      return acc;
    }, {} as Record<string, Category & { translations: CategoryTranslation[] }>);

    return Object.values(groupedCategories);
  }

  async getCategoryBySlug(slug: string, language?: string): Promise<(Category & { translations?: CategoryTranslation[] }) | undefined> {
    const categoryData = await db
      .select()
      .from(categories)
      .leftJoin(categoryTranslations, eq(categories.id, categoryTranslations.categoryId))
      .where(and(eq(categories.slug, slug), eq(categories.isActive, true)));

    if (categoryData.length === 0) return undefined;

    const category = categoryData[0].categories;
    if (!category) return undefined;
    
    const translations = categoryData
      .map(row => row.category_translations)
      .filter(t => t && (!language || t.language === language)) as CategoryTranslation[];

    return { ...category, translations };
  }

  async createCategory(category: InsertCategory, translations: InsertCategoryTranslation[]): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    
    if (translations.length > 0) {
      await db.insert(categoryTranslations).values(
        translations.map(t => ({ ...t, categoryId: newCategory.id }))
      );
    }

    return newCategory;
  }

  async updateCategory(id: string, category: Partial<InsertCategory>, translations: InsertCategoryTranslation[]): Promise<Category> {
    const [updatedCategory] = await db
      .update(categories)
      .set({ ...category, updatedAt: new Date() })
      .where(eq(categories.id, id))
      .returning();

    // Delete existing translations and insert new ones
    await db.delete(categoryTranslations).where(eq(categoryTranslations.categoryId, id));
    if (translations.length > 0) {
      await db.insert(categoryTranslations).values(
        translations.map(t => ({ ...t, categoryId: id }))
      );
    }

    return updatedCategory;
  }

  async deleteCategory(id: string): Promise<void> {
    await db.delete(categories).where(eq(categories.id, id));
  }

  // Product operations
  async getProducts(options: {
    categoryId?: string;
    language?: string;
    featured?: boolean;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<{ products: (Product & { translations?: ProductTranslation[]; category?: Category })[], total: number }> {
    const { categoryId, language, featured, search, limit = 20, offset = 0 } = options;

    let conditions = [eq(products.isActive, true)];
    
    if (categoryId) {
      conditions.push(eq(products.categoryId, categoryId));
    }
    
    if (featured) {
      conditions.push(eq(products.isFeatured, true));
    }

    const query = db
      .select()
      .from(products)
      .leftJoin(productTranslations, eq(products.id, productTranslations.productId))
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(and(...conditions))
      .orderBy(desc(products.createdAt))
      .limit(limit)
      .offset(offset);

    const productsData = await query;

    // Count total
    const [{ count: total }] = await db
      .select({ count: count() })
      .from(products)
      .where(and(...conditions));

    const groupedProducts = productsData.reduce((acc, row) => {
      const product = row.products;
      const translation = row.product_translations;
      const category = row.categories;

      if (!acc[product.id]) {
        acc[product.id] = { ...product, translations: [], category: category || undefined };
      }

      if (translation && (!language || translation.language === language)) {
        acc[product.id].translations!.push(translation);
      }

      return acc;
    }, {} as Record<string, Product & { translations: ProductTranslation[]; category?: Category }>);

    let filteredProducts = Object.values(groupedProducts);

    // Apply search filter
    if (search) {
      filteredProducts = filteredProducts.filter(product => {
        const hasMatchInTranslations = product.translations?.some(t => 
          t.name.toLowerCase().includes(search.toLowerCase()) ||
          t.description?.toLowerCase().includes(search.toLowerCase())
        );
        return hasMatchInTranslations;
      });
    }

    return { products: filteredProducts, total };
  }

  async getProductBySlug(slug: string, language?: string): Promise<(Product & { translations?: ProductTranslation[]; category?: Category }) | undefined> {
    const productData = await db
      .select()
      .from(products)
      .leftJoin(productTranslations, eq(products.id, productTranslations.productId))
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(and(eq(products.slug, slug), eq(products.isActive, true)));

    if (productData.length === 0) return undefined;

    const product = productData[0].products;
    if (!product) return undefined;
    
    const category = productData[0].categories;
    const translations = productData
      .map(row => row.product_translations)
      .filter(t => t && (!language || t.language === language)) as ProductTranslation[];

    return { ...product, translations, category: category || undefined };
  }

  async createProduct(product: InsertProduct, translations: InsertProductTranslation[]): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    
    if (translations.length > 0) {
      await db.insert(productTranslations).values(
        translations.map(t => ({ ...t, productId: newProduct.id }))
      );
    }

    return newProduct;
  }

  async updateProduct(id: string, product: Partial<InsertProduct>, translations: InsertProductTranslation[]): Promise<Product> {
    const [updatedProduct] = await db
      .update(products)
      .set({ ...product, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();

    // Delete existing translations and insert new ones
    await db.delete(productTranslations).where(eq(productTranslations.productId, id));
    if (translations.length > 0) {
      await db.insert(productTranslations).values(
        translations.map(t => ({ ...t, productId: id }))
      );
    }

    return updatedProduct;
  }

  async updateProductFeatured(id: string, isFeatured: boolean): Promise<void> {
    await db
      .update(products)
      .set({ isFeatured, updatedAt: new Date() })
      .where(eq(products.id, id));
  }

  async deleteProduct(id: string): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  // Like operations
  async toggleProductLike(userId: string, productId: string): Promise<{ liked: boolean; likesCount: number }> {
    const existingLike = await db
      .select()
      .from(productLikes)
      .where(and(eq(productLikes.userId, userId), eq(productLikes.productId, productId)))
      .limit(1);

    let liked: boolean;

    if (existingLike.length > 0) {
      // Remove like
      await db
        .delete(productLikes)
        .where(and(eq(productLikes.userId, userId), eq(productLikes.productId, productId)));
      
      await db
        .update(products)
        .set({ likesCount: sql`${products.likesCount} - 1` })
        .where(eq(products.id, productId));
      
      liked = false;
    } else {
      // Add like
      await db.insert(productLikes).values({ userId, productId });
      
      await db
        .update(products)
        .set({ likesCount: sql`${products.likesCount} + 1` })
        .where(eq(products.id, productId));
      
      liked = true;
    }

    const [product] = await db
      .select({ likesCount: products.likesCount })
      .from(products)
      .where(eq(products.id, productId));

    return { liked, likesCount: product?.likesCount || 0 };
  }

  async getUserLikedProducts(userId: string, language?: string): Promise<(Product & { translations?: ProductTranslation[] })[]> {
    const likedProductsData = await db
      .select()
      .from(productLikes)
      .innerJoin(products, eq(productLikes.productId, products.id))
      .leftJoin(productTranslations, eq(products.id, productTranslations.productId))
      .where(and(eq(productLikes.userId, userId), eq(products.isActive, true)))
      .orderBy(desc(productLikes.createdAt));

    const groupedProducts = likedProductsData.reduce((acc, row) => {
      const product = row.products;
      const translation = row.product_translations;

      if (!acc[product.id]) {
        acc[product.id] = { ...product, translations: [] };
      }

      if (translation && (!language || translation.language === language)) {
        acc[product.id].translations!.push(translation);
      }

      return acc;
    }, {} as Record<string, Product & { translations: ProductTranslation[] }>);

    return Object.values(groupedProducts);
  }

  // Cart operations
  async getCartItems(sessionId: string, userId?: string): Promise<(CartItem & { product?: Product & { translations?: ProductTranslation[] } })[]> {
    const cartData = await db
      .select()
      .from(cartItems)
      .leftJoin(products, eq(cartItems.productId, products.id))
      .leftJoin(productTranslations, eq(products.id, productTranslations.productId))
      .where(
        userId 
          ? eq(cartItems.userId, userId)
          : eq(cartItems.sessionId, sessionId)
      );

    const groupedCart = cartData.reduce((acc, row) => {
      const cartItem = row.cart_items;
      const product = row.products;
      const translation = row.product_translations;

      if (!acc[cartItem.id]) {
        acc[cartItem.id] = { ...cartItem, product: product ? { ...product, translations: [] } : undefined };
      }

      if (translation && acc[cartItem.id].product) {
        acc[cartItem.id].product!.translations!.push(translation);
      }

      return acc;
    }, {} as Record<string, CartItem & { product?: Product & { translations: ProductTranslation[] } }>);

    return Object.values(groupedCart);
  }

  async addToCart(data: { sessionId: string; userId?: string; productId: string; packageSize: string; quantity: number }): Promise<CartItem> {
    // Check if item already exists in cart
    const existingItem = await db
      .select()
      .from(cartItems)
      .where(
        and(
          eq(cartItems.productId, data.productId),
          eq(cartItems.packageSize, data.packageSize),
          data.userId 
            ? eq(cartItems.userId, data.userId)
            : eq(cartItems.sessionId, data.sessionId)
        )
      )
      .limit(1);

    if (existingItem.length > 0) {
      // Update existing item quantity
      const [updatedItem] = await db
        .update(cartItems)
        .set({ 
          quantity: existingItem[0].quantity + data.quantity,
          updatedAt: new Date()
        })
        .where(eq(cartItems.id, existingItem[0].id))
        .returning();
      
      return updatedItem;
    } else {
      // Create new cart item
      const [newItem] = await db
        .insert(cartItems)
        .values({
          sessionId: data.sessionId,
          userId: data.userId,
          productId: data.productId,
          packageSize: data.packageSize,
          quantity: data.quantity
        })
        .returning();
      
      return newItem;
    }
  }

  async updateCartItem(id: string, quantity: number): Promise<CartItem> {
    const [updatedItem] = await db
      .update(cartItems)
      .set({ quantity, updatedAt: new Date() })
      .where(eq(cartItems.id, id))
      .returning();

    return updatedItem;
  }

  async removeFromCart(id: string): Promise<void> {
    await db.delete(cartItems).where(eq(cartItems.id, id));
  }

  async clearCart(sessionId: string, userId?: string): Promise<void> {
    await db
      .delete(cartItems)
      .where(
        userId 
          ? eq(cartItems.userId, userId)
          : eq(cartItems.sessionId, sessionId)
      );
  }

  // Order operations
  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db.insert(orders).values(order).returning();
    return newOrder;
  }

  async getOrders(limit = 50, offset = 0): Promise<{ orders: Order[], total: number }> {
    const ordersData = await db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ count: total }] = await db
      .select({ count: count() })
      .from(orders);

    return { orders: ordersData, total };
  }

  async updateOrderStatus(id: string, status: string): Promise<Order> {
    const [updatedOrder] = await db
      .update(orders)
      .set({ status, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();

    return updatedOrder;
  }

  async getUserByPhone(phone: string) {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.phone, phone));
    return user;
  }

  async cleanupTelegramVerifications(phone: string) {
    await db.delete(telegramVerifications)
      .where(eq(telegramVerifications.phone, phone));
  }

  // Profile management methods
  async updateUserProfile(id: string, updates: Partial<User>): Promise<User> {
    // Get current user data first
    const currentUser = await this.getUser(id);
    if (!currentUser) {
      throw new Error("User not found");
    }

    // If email is being updated and it's the same as current email, don't include it in the update
    if (updates.email && updates.email === currentUser.email) {
      delete updates.email;
    }

    const [updatedUser] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();

    return updatedUser;
  }

  async updateUserPassword(id: string, passwordHash: string): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({ password: passwordHash, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();

    return updatedUser;
  }

  async generateEmailVerificationCode(id: string, email: string): Promise<string> {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await db
      .update(users)
      .set({ 
        emailVerificationCode: code, 
        emailVerificationExpiry: expiry,
        updatedAt: new Date()
      })
      .where(eq(users.id, id));

    return code;
  }

  async verifyEmailCode(id: string, code: string): Promise<boolean> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, id));

    if (!user || !user.emailVerificationCode || !user.emailVerificationExpiry) {
      return false;
    }

    if (user.emailVerificationCode !== code) {
      return false;
    }

    if (user.emailVerificationExpiry < new Date()) {
      return false;
    }

    // Mark email as verified and clear verification code
    await db
      .update(users)
      .set({ 
        isEmailVerified: true,
        emailVerificationCode: null,
        emailVerificationExpiry: null,
        updatedAt: new Date()
      })
      .where(eq(users.id, id));

    return true;
  }

  async verifyUserWithTelegram(phone: string, telegramId: string, telegramUsername?: string): Promise<User | null> {
    try {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.phone, phone));

      if (!user) {
        return null;
      }

      // Update user with verification and Telegram data
      const [updatedUser] = await db
        .update(users)
        .set({
          isVerified: true,
          telegramId,
          telegramUsername,
          updatedAt: new Date()
        })
        .where(eq(users.id, user.id))
        .returning();

      return updatedUser;
    } catch (error) {
      console.error('Error verifying user with Telegram:', error);
      return null;
    }
  }
}

export const storage = new DatabaseStorage();
