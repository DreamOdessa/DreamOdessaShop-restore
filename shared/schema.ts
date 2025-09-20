import { sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  text,
  varchar,
  timestamp,
  boolean,
  decimal,
  integer,
  uuid,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table
export const users = pgTable("users", {
  id: varchar("id").primaryKey(),
  email: varchar("email").unique(),
  phone: varchar("phone").unique(),
  password: varchar("password"),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").default("user"), // user, admin, editor
  isVerified: boolean("is_verified").default(false),
  isEmailVerified: boolean("is_email_verified").default(false),
  emailVerificationCode: varchar("email_verification_code"),
  emailVerificationExpiry: timestamp("email_verification_expiry"),
  verificationCode: varchar("verification_code"),
  verificationExpiry: timestamp("verification_expiry"),
  googleId: varchar("google_id").unique(),
  appleId: varchar("apple_id").unique(),
  telegramId: varchar("telegram_id").unique(),
  telegramUsername: varchar("telegram_username"),
  notificationPreference: varchar("notification_preference").default("telegram"), // email, telegram, both
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Telegram verification table for temporary verification data
export const telegramVerifications = pgTable("telegram_verifications", {
  id: varchar("id").primaryKey(),
  phone: varchar("phone").notNull(),
  code: varchar("code").notNull(),
  telegramId: varchar("telegram_id"),
  verified: boolean("verified").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),
});

// Categories table
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: varchar("slug", { length: 255 }).unique().notNull(),
  imageUrl: varchar("image_url"),
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Category translations
export const categoryTranslations = pgTable("category_translations", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "cascade" }).notNull(),
  language: varchar("language", { length: 2 }).notNull(), // en, ru, ua
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  seoTitle: varchar("seo_title"),
  seoDescription: text("seo_description"),
});

// Products table
export const products = pgTable("products", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: uuid("category_id").references(() => categories.id).notNull(),
  slug: varchar("slug", { length: 255 }).unique().notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  basePriceFor: varchar("base_price_for", { length: 20 }).default("100g"), // For which package size the price is set
  imageUrl: varchar("image_url"),
  imageUrl2: varchar("image_url2"), // Second image for hover effect
  galleryImages: text("gallery_images").array(),
  availablePackages: text("available_packages").array().default(sql`ARRAY['50г', '100г', '500г', '1кг']`),
  isActive: boolean("is_active").default(true),
  isFeatured: boolean("is_featured").default(false),
  sortOrder: integer("sort_order").default(0),
  likesCount: integer("likes_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Product translations
export const productTranslations = pgTable("product_translations", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: uuid("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
  language: varchar("language", { length: 2 }).notNull(), // en, ru, ua
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  shortDescription: text("short_description"),
  seoTitle: varchar("seo_title"),
  seoDescription: text("seo_description"),
});

// Product likes
export const productLikes = pgTable("product_likes", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: uuid("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Cart items table
export const cartItems = pgTable("cart_items", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull(), // for guest users
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }), // for logged in users
  productId: uuid("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
  packageSize: varchar("package_size", { length: 50 }).notNull(),
  quantity: integer("quantity").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Orders table
export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  customerName: varchar("customer_name", { length: 255 }).notNull(),
  customerPhone: varchar("customer_phone", { length: 50 }).notNull(),
  customerComment: text("customer_comment"),
  productId: uuid("product_id").references(() => products.id),
  packageSize: varchar("package_size", { length: 50 }),
  quantity: integer("quantity").notNull().default(1),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status").default("pending"), // pending, confirmed, completed, cancelled
  telegramSent: boolean("telegram_sent").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  productLikes: many(productLikes),
  cartItems: many(cartItems),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
  translations: many(categoryTranslations),
}));

export const categoryTranslationsRelations = relations(categoryTranslations, ({ one }) => ({
  category: one(categories, {
    fields: [categoryTranslations.categoryId],
    references: [categories.id],
  }),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  translations: many(productTranslations),
  likes: many(productLikes),
  cartItems: many(cartItems),
  orders: many(orders),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  product: one(products, {
    fields: [cartItems.productId],
    references: [products.id],
  }),
  user: one(users, {
    fields: [cartItems.userId],
    references: [users.id],
  }),
}));

export const productTranslationsRelations = relations(productTranslations, ({ one }) => ({
  product: one(products, {
    fields: [productTranslations.productId],
    references: [products.id],
  }),
}));

export const productLikesRelations = relations(productLikes, ({ one }) => ({
  product: one(products, {
    fields: [productLikes.productId],
    references: [products.id],
  }),
  user: one(users, {
    fields: [productLikes.userId],
    references: [users.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  product: one(products, {
    fields: [orders.productId],
    references: [products.id],
  }),
}));

// Schema types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

export type CategoryTranslation = typeof categoryTranslations.$inferSelect;
export type InsertCategoryTranslation = typeof categoryTranslations.$inferInsert;

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

export type ProductTranslation = typeof productTranslations.$inferSelect;
export type InsertProductTranslation = typeof productTranslations.$inferInsert;

export type ProductLike = typeof productLikes.$inferSelect;
export type InsertProductLike = typeof productLikes.$inferInsert;

export type CartItem = typeof cartItems.$inferSelect;
export type InsertCartItem = typeof cartItems.$inferInsert;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

// Validation schemas
export const insertCartItemSchema = createInsertSchema(cartItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Category schemas
export const insertCategorySchema = createInsertSchema(categories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCategoryTranslationSchema = createInsertSchema(categoryTranslations).omit({
  id: true,
  categoryId: true, // categoryId is set automatically when creating
});

// Product schemas  
export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  likesCount: true,
}).extend({
  price: z.union([z.string(), z.number()]).transform((val) => 
    typeof val === 'string' ? val : val.toString()
  ),
});

export const insertProductTranslationSchema = createInsertSchema(productTranslations).omit({
  id: true,
  productId: true, // productId is set automatically when creating
});

export const insertOrderSchema = createInsertSchema(orders).pick({
  customerName: true,
  customerPhone: true,
  customerComment: true,
  productId: true,
  packageSize: true,
  quantity: true,
  totalAmount: true,
});

export const insertProductLikeSchema = createInsertSchema(productLikes).pick({
  productId: true,
});

// User schema
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  verificationCode: true,
  verificationExpiry: true,
});

// Profile update schema
export const updateProfileSchema = z.object({
  firstName: z.string().min(1, "Введіть ім'я"),
  lastName: z.string().min(1, "Введіть прізвище"),
  email: z.string().email("Введіть правильний email").optional().or(z.literal("")),
  phone: z.string().optional(),
  profileImageUrl: z.string().optional(),
  notificationPreference: z.enum(["email", "telegram", "both"]).optional(),
});

// Email verification schema
export const emailVerificationSchema = z.object({
  email: z.string().email("Введіть правильний email"),
});

// Password change schema
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Введіть поточний пароль"),
  newPassword: z.string().min(6, "Новий пароль повинен містити мінімум 6 символів"),
  confirmNewPassword: z.string().min(1, "Підтвердіть новий пароль"),
}).refine((data) => data.newPassword === data.confirmNewPassword, {
  message: "Паролі не співпадають",
  path: ["confirmNewPassword"],
});

// Auth schemas
export const loginSchema = z.object({
  phone: z.string().min(13, "Введіть повний номер телефону").startsWith("+380", "Номер повинен починатися з +380"),
  password: z.string().min(6, "Пароль повинен містити мінімум 6 символів"),
});

export const registerSchema = z.object({
  phone: z.string().min(13, "Введіть повний номер телефону").startsWith("+380", "Номер повинен починатися з +380"),
  password: z.string().min(6, "Пароль повинен містити мінімум 6 символів"),
  confirmPassword: z.string().min(1, "Підтвердіть пароль"),
  firstName: z.string().min(1, "Введіть ім'я"),
  lastName: z.string().min(1, "Введіть прізвище"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Паролі не співпадають",
  path: ["confirmPassword"],
});

export const verifyCodeSchema = z.object({
  code: z.string().length(6, "Код повинен містити 6 цифр"),
});

export type LoginData = z.infer<typeof loginSchema>;
export type RegisterData = z.infer<typeof registerSchema>;
export type VerifyCodeData = z.infer<typeof verifyCodeSchema>;
export type UpdateProfileData = z.infer<typeof updateProfileSchema>;
export type EmailVerificationData = z.infer<typeof emailVerificationSchema>;
export type ChangePasswordData = z.infer<typeof changePasswordSchema>;
