# Overview

Dream is a multilingual e-commerce platform for selling decorative cocktail garnishes and fruit chips. The application serves as both a customer-facing storefront and an admin management system. Built as a full-stack web application, it features a React frontend with shadcn/ui components and an Express.js backend with PostgreSQL database. The platform supports three languages (English, Russian, Ukrainian) with Ukrainian as primary interface language, and includes features like product management, user authentication, favorites system, automatic slug generation, mobile photo uploads, and Telegram notifications for orders.

# User Preferences

Preferred communication style: Simple, everyday language.
Preferred language: Russian - user prefers communication in Russian language.
Interface language: Ukrainian - Ukrainian is the default/primary interface language for the application, with Russian and English as secondary language options for convenience.

# Recent Changes (August 28, 2025)

## Database Recreation and Clean Setup - COMPLETED ✅
- **Database completely recreated**: Resolved all console errors by dropping and recreating all tables
- **Fixed unique constraint conflicts**: Created deployment scripts to handle `users_telegram_id_unique` constraint errors
- **Registration system fixed**: Resolved hashPassword error for phone-only registration
- **API working perfectly**: Categories API returns proper data with translations (HTTP 200)
- **React Query optimization**: Fixed caching issues with staleTime: 0 and gcTime: 0
- **Clean database**: Removed test categories - user will create own categories via admin panel
- **Deployment preparation**: Created scripts/deploy.sh and DEPLOY-INSTRUCTIONS.md for conflict resolution

## Deployment Fixes - COMPLETED ✅
- **Telegram bot startup fixed**: Bot now starts after server initialization to prevent blocking
- **Production URL handling**: Bot correctly uses production domains and custom domains
- **Error handling improved**: Bot failures won't crash deployment
- **Environment detection**: Better production vs development configuration
- **Non-blocking initialization**: Server starts immediately, bot initializes with delay
- **Documentation**: Created DEPLOY-FIX.md with deployment improvements

# Previous Changes (August 27, 2025)

## Profile Settings System - COMPLETED
- **Complete profile management**: Created comprehensive `/profile/settings` page with tabbed interface
- **Avatar upload system**: Users can upload profile pictures (up to 5MB) using multer and Object Storage
- **Email verification**: Real email sending via nodemailer with Gmail SMTP integration
- **Password management**: Secure password change with current password verification
- **Back navigation**: Elegant transparent back button with smooth hover effects
- **Database schema**: Added email verification fields and avatar support
- **Mixed verification**: Email users get email codes, phone users use Telegram bot verification
- **Phone-only registration**: Removed email from registration form, now only phone number required
- **Notification preferences**: Added new settings tab for choosing email/telegram/both notifications
- **Email as optional**: Email moved to profile settings for notifications about products and discounts

# Previous Changes (August 24, 2025)

## Image System Fixes - COMPLETED
- **Fixed category images**: Updated admin panel to convert Google Storage URLs to public routes
- **Consistent image access**: Both products and categories now use `/public-objects/uploads/` endpoint
- **Working category gallery**: Images display properly in categories carousel on homepage
- **Streamlined upload system**: All new image uploads automatically use correct public URLs

## Product Card Image System Implementation - COMPLETED
- **Dual image system**: Products now support main image (imageUrl) and hover image (imageUrl2)
- **Public storage upload**: Created proper public upload endpoint for product images
- **Automatic price calculation**: Prices calculated based on base package size (basePriceFor field)
- **Admin panel enhancements**: Added fields for second image upload and base package selection
- **Database schema updated**: Added image_url2 and base_price_for columns to products table
- **Image hover effects**: Smooth transition between main and application images on card hover
- **Upload system fixed**: Images now upload to public directory with proper access permissions
- **Product page removal**: Deleted individual product view pages - all interactions from product cards
- **Vertical back button**: Elegant transparent button on left edge with smooth hover effects

## Google OAuth Fixed for Custom Domain
- **Custom domain integration**: Updated auth system for production domain `dream-odessa.com`
- **Multi-environment support**: Code handles both development (Replit) and production (custom domain) 
- **Redirect URI configuration**: Proper callback URLs for both environments
- **Working development OAuth**: Google authentication fully functional in development mode
- **Production ready**: Ready for deployment with custom domain Google OAuth support

# Previous Changes (August 17, 2025)

## Authentication System Overhaul
- **Removed Replit Auth completely** and implemented custom authentication system
- **Manual registration/login** with email or phone number support
- **Google OAuth integration** using passport-google-oauth20 - FIXED callback URL issue
- **Telegram verification system** replacing SMS - users verify phone numbers through a Telegram bot
- **Admin rights** restricted exclusively to denyakray@gmail.com email
- **Database schema updated** with new user fields: telegramId, telegramUsername, verification codes
- **Session management** using PostgreSQL session storage with connect-pg-simple

## Telegram Bot Integration - COMPLETED
- **@DREAM_zakbot successfully deployed and working**
- **Contact-based verification** - users click "Share Contact" button instead of manual code entry
- **Automatic verification flow**: register on site → share contact in bot → instant verification
- **API endpoints**: /api/telegram/check-phone and /api/telegram/verify-contact
- **Simplified UX**: no manual code typing needed, just one button click in Telegram
- **Working bot token**: 8118662515:AAHPtZjPM3kIiX7jdblLtMIgKfBfAPVmN8c

## Parallax Background System - COMPLETED
- **Hero section parallax FIXED** - migrated from JavaScript to CSS parallax for better performance
- **CSS parallax implementation** using `background-attachment: fixed` prevents server lag
- **New hero background** - updated to cocktails image (IMG_6939) with parallax effect
- **Performance optimization** - removed JavaScript scroll listeners that caused site slowdown
- **Consistent parallax effects** - both hero and recommended products sections use same CSS approach
- **No overlay effects** - clean background display without semi-transparent overlays per user preference

## UI Fixes - COMPLETED
- **Google OAuth callback URL FIXED** - now uses proper HTTPS URL for Replit domain
- **Burger menu navigation** fully functional with wouter routing across all categories

# System Architecture

## Frontend Architecture
The client uses a React-based Single Page Application (SPA) built with:
- **Vite** as the build tool and development server
- **Wouter** for lightweight client-side routing instead of React Router
- **TanStack Query (React Query)** for server state management and API caching
- **shadcn/ui** component library built on Radix UI primitives
- **Tailwind CSS** for styling with a custom design system
- **TypeScript** for type safety throughout the application

The frontend follows a component-driven architecture with shared UI components, custom hooks for business logic, and a centralized query client for API interactions.

## Backend Architecture
The server is built with:
- **Express.js** as the web framework
- **Drizzle ORM** for database interactions with type-safe queries
- **Neon PostgreSQL** as the primary database
- **Replit Authentication** for user session management using OpenID Connect
- **Express sessions** with PostgreSQL session storage

The backend follows RESTful API conventions with centralized route handling and proper error management.

## Database Design
The database schema supports multilingual content through separate translation tables:
- **Core entities**: users, categories, products, orders, product_likes
- **Translation tables**: category_translations, product_translations
- **Session management**: sessions table for user authentication
- **Relational structure** linking products to categories and users to likes/orders

## Authentication & Authorization
- **Replit Auth integration** using OpenID Connect for secure user authentication
- **Session-based authentication** with PostgreSQL session storage
- **Role-based access control** with user roles (user, admin, editor)
- **Secure cookie handling** with proper HTTP-only and secure flags

## Internationalization (i18n)
- **Multi-language support** for English, Russian, and Ukrainian
- **Content translations** stored in database for dynamic content
- **Client-side translation system** for UI text using a custom language provider
- **Language switching** with context-based translation management

## File Upload & Storage
- **Google Cloud Storage** integration for image uploads
- **Uppy.js** file upload components for enhanced user experience
- **Image optimization** capabilities for web performance

# External Dependencies

## Core Services
- **Neon Database** - Serverless PostgreSQL hosting for primary data storage
- **Replit Authentication** - OAuth-based user authentication service
- **Google Cloud Storage** - File storage and CDN for product images
- **Telegram Bot API** - Order notification system for admin alerts

## Development & Deployment
- **Vite** - Frontend build tool and development server
- **Replit Platform** - Development environment and deployment platform
- **TypeScript** - Static type checking and enhanced developer experience

## UI & Styling
- **shadcn/ui** - Pre-built accessible React components
- **Radix UI** - Headless UI component primitives
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Icon library for consistent iconography

## State Management & Data Fetching
- **TanStack Query** - Server state management and caching
- **Wouter** - Lightweight routing solution
- **React Hook Form** - Form state management and validation
- **Zod** - Runtime type validation and schema definition

## Database & ORM
- **Drizzle ORM** - Type-safe database toolkit
- **Drizzle Kit** - Database migration and management tools
- **@neondatabase/serverless** - Neon database driver for serverless environments