import { pgTable, foreignKey, uuid, varchar, timestamp, text, boolean, integer, numeric, unique, index, jsonb } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const productLikes = pgTable("product_likes", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	productId: uuid("product_id").notNull(),
	userId: varchar("user_id").notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "product_likes_product_id_products_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "product_likes_user_id_users_id_fk"
		}),
]);

export const orders = pgTable("orders", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	customerName: varchar("customer_name", { length: 255 }).notNull(),
	customerPhone: varchar("customer_phone", { length: 50 }).notNull(),
	customerComment: text("customer_comment"),
	productId: uuid("product_id"),
	status: varchar().default('pending'),
	telegramSent: boolean("telegram_sent").default(false),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
	packageSize: varchar("package_size", { length: 50 }),
	quantity: integer().default(1).notNull(),
	totalAmount: numeric("total_amount", { precision: 10, scale:  2 }).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "orders_product_id_products_id_fk"
		}),
]);

export const categories = pgTable("categories", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	slug: varchar({ length: 255 }).notNull(),
	imageUrl: varchar("image_url"),
	sortOrder: integer("sort_order").default(0),
	isActive: boolean("is_active").default(true),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	unique("categories_slug_unique").on(table.slug),
]);

export const sessions = pgTable("sessions", {
	sid: varchar().primaryKey().notNull(),
	sess: jsonb().notNull(),
	expire: timestamp({ mode: 'string' }).notNull(),
}, (table) => [
	index("IDX_session_expire").using("btree", table.expire.asc().nullsLast().op("timestamp_ops")),
]);

export const categoryTranslations = pgTable("category_translations", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	categoryId: uuid("category_id").notNull(),
	language: varchar({ length: 2 }).notNull(),
	name: varchar({ length: 255 }).notNull(),
	description: text(),
	seoTitle: varchar("seo_title"),
	seoDescription: text("seo_description"),
}, (table) => [
	foreignKey({
			columns: [table.categoryId],
			foreignColumns: [categories.id],
			name: "category_translations_category_id_categories_id_fk"
		}).onDelete("cascade"),
]);

export const productTranslations = pgTable("product_translations", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	productId: uuid("product_id").notNull(),
	language: varchar({ length: 2 }).notNull(),
	name: varchar({ length: 255 }).notNull(),
	description: text(),
	shortDescription: text("short_description"),
	seoTitle: varchar("seo_title"),
	seoDescription: text("seo_description"),
}, (table) => [
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "product_translations_product_id_products_id_fk"
		}).onDelete("cascade"),
]);

export const cartItems = pgTable("cart_items", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	sessionId: varchar("session_id").notNull(),
	userId: varchar("user_id"),
	productId: uuid("product_id").notNull(),
	packageSize: varchar("package_size", { length: 50 }).notNull(),
	quantity: integer().default(1).notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "cart_items_product_id_products_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "cart_items_user_id_users_id_fk"
		}),
]);

export const telegramVerifications = pgTable("telegram_verifications", {
	id: varchar().primaryKey().notNull(),
	phone: varchar().notNull(),
	code: varchar().notNull(),
	telegramId: varchar("telegram_id"),
	verified: boolean().default(false),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	expiresAt: timestamp("expires_at", { mode: 'string' }).notNull(),
});

export const products = pgTable("products", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	categoryId: uuid("category_id").notNull(),
	slug: varchar({ length: 255 }).notNull(),
	price: numeric({ precision: 10, scale:  2 }).notNull(),
	imageUrl: varchar("image_url"),
	galleryImages: text("gallery_images").array(),
	isActive: boolean("is_active").default(true),
	isFeatured: boolean("is_featured").default(false),
	sortOrder: integer("sort_order").default(0),
	likesCount: integer("likes_count").default(0),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
	availablePackages: text("available_packages").array().default(["RAY['50г'::text", "'100г'::text", "'500г'::text", "'1кг'::tex"]),
	basePriceFor: varchar("base_price_for", { length: 20 }).default('100g'),
	imageUrl2: varchar("image_url2"),
}, (table) => [
	foreignKey({
			columns: [table.categoryId],
			foreignColumns: [categories.id],
			name: "products_category_id_categories_id_fk"
		}),
	unique("products_slug_unique").on(table.slug),
]);

export const users = pgTable("users", {
	id: varchar().default(gen_random_uuid()).primaryKey().notNull(),
	email: varchar(),
	firstName: varchar("first_name"),
	lastName: varchar("last_name"),
	profileImageUrl: varchar("profile_image_url"),
	role: varchar().default('user'),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
	phone: varchar(),
	password: varchar(),
	isVerified: boolean("is_verified").default(false),
	verificationCode: varchar("verification_code"),
	verificationExpiry: timestamp("verification_expiry", { mode: 'string' }),
	googleId: varchar("google_id"),
	appleId: varchar("apple_id"),
	telegramId: varchar("telegram_id"),
	telegramUsername: varchar("telegram_username"),
	isEmailVerified: boolean("is_email_verified").default(false),
	emailVerificationCode: varchar("email_verification_code"),
	emailVerificationExpiry: timestamp("email_verification_expiry", { mode: 'string' }),
	notificationPreference: varchar("notification_preference").default('telegram'),
}, (table) => [
	unique("users_email_unique").on(table.email),
	unique("users_phone_unique").on(table.phone),
	unique("users_google_id_unique").on(table.googleId),
	unique("users_apple_id_unique").on(table.appleId),
	unique("users_telegram_id_key").on(table.telegramId),
]);
