import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../shared/schema";

const { 
  users, categories, categoryTranslations, products, productTranslations,
  orders, cartItems, productLikes, telegramVerifications, sessions
} = schema;

const connectionString = process.env.DATABASE_URL!;
const client = postgres(connectionString);
const db = drizzle(client, { schema });

async function cleanDeploy() {
  console.log("🧹 Starting clean deployment...");
  
  try {
    // Drop unique constraints that may cause conflicts
    console.log("📋 Dropping potential conflicting constraints...");
    
    const constraintsToCheck = [
      'users_email_unique',
      'users_phone_unique', 
      'users_google_id_unique',
      'users_apple_id_unique',
      'users_telegram_id_unique',
      'categories_slug_unique'
    ];

    for (const constraint of constraintsToCheck) {
      try {
        await client`ALTER TABLE users DROP CONSTRAINT IF EXISTS ${client(constraint)}`;
        await client`ALTER TABLE categories DROP CONSTRAINT IF EXISTS ${client(constraint)}`;
      } catch (error) {
        // Ignore errors for non-existent constraints
      }
    }

    console.log("✅ Constraints cleaned");
    console.log("🎯 Clean deployment completed successfully!");
    
  } catch (error) {
    console.error("❌ Error during clean deployment:", error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  cleanDeploy();
}

export { cleanDeploy };