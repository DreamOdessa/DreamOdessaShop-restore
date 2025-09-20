import { relations } from "drizzle-orm/relations";
import { products, productLikes, users, orders, categories, categoryTranslations, productTranslations, cartItems } from "./schema";

export const productLikesRelations = relations(productLikes, ({one}) => ({
	product: one(products, {
		fields: [productLikes.productId],
		references: [products.id]
	}),
	user: one(users, {
		fields: [productLikes.userId],
		references: [users.id]
	}),
}));

export const productsRelations = relations(products, ({one, many}) => ({
	productLikes: many(productLikes),
	orders: many(orders),
	productTranslations: many(productTranslations),
	cartItems: many(cartItems),
	category: one(categories, {
		fields: [products.categoryId],
		references: [categories.id]
	}),
}));

export const usersRelations = relations(users, ({many}) => ({
	productLikes: many(productLikes),
	cartItems: many(cartItems),
}));

export const ordersRelations = relations(orders, ({one}) => ({
	product: one(products, {
		fields: [orders.productId],
		references: [products.id]
	}),
}));

export const categoryTranslationsRelations = relations(categoryTranslations, ({one}) => ({
	category: one(categories, {
		fields: [categoryTranslations.categoryId],
		references: [categories.id]
	}),
}));

export const categoriesRelations = relations(categories, ({many}) => ({
	categoryTranslations: many(categoryTranslations),
	products: many(products),
}));

export const productTranslationsRelations = relations(productTranslations, ({one}) => ({
	product: one(products, {
		fields: [productTranslations.productId],
		references: [products.id]
	}),
}));

export const cartItemsRelations = relations(cartItems, ({one}) => ({
	product: one(products, {
		fields: [cartItems.productId],
		references: [products.id]
	}),
	user: one(users, {
		fields: [cartItems.userId],
		references: [users.id]
	}),
}));