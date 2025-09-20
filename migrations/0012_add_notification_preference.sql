-- Add notification preference column to users table
ALTER TABLE users ADD COLUMN notification_preference VARCHAR DEFAULT 'telegram';

-- Set existing users to telegram preference
UPDATE users SET notification_preference = 'telegram' WHERE notification_preference IS NULL;