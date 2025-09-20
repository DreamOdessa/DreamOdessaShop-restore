-- Add email verification fields to users table
ALTER TABLE users 
ADD COLUMN is_email_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN email_verification_code VARCHAR,
ADD COLUMN email_verification_expiry TIMESTAMP;