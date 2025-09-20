import { Express, RequestHandler } from "express";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as DbUser } from "@shared/schema";

declare global {
  namespace Express {
    interface User extends DbUser {}
  }
}

const scryptAsync = promisify(scrypt);

// Password hashing
async function hashPassword(password: string): Promise<string> {
  if (!password) {
    throw new Error("Password is required for hashing");
  }
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string): Promise<boolean> {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

// Telegram verification system
async function sendTelegramVerification(emailOrPhone: string, code: string): Promise<boolean> {
  console.log(`Verification code for ${emailOrPhone}: ${code}`);
  
  if (isEmail(emailOrPhone)) {
    // For email - send through email service
    try {
      const { emailService } = await import('./emailService');
      const emailSent = await emailService.sendVerificationCode(emailOrPhone, code);
      return emailSent;
    } catch (error) {
      console.error('Error sending email verification:', error);
      return false;
    }
  } else {
    // For phone - use Telegram bot verification
    // Store verification data for Telegram bot to pick up
    await storage.createTelegramVerification(emailOrPhone, code);
    console.log(`Telegram verification created for ${emailOrPhone} with code ${code}`);
    return true;
  }
}

function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function isEmail(emailOrPhone: string): boolean {
  return emailOrPhone.includes("@") && emailOrPhone.includes(".");
}

// Check if user is admin
function isAdmin(email?: string): boolean {
  return email === 'denyakray@gmail.com';
}

export function setupAuth(app: Express) {
  // Session configuration
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });

  app.set("trust proxy", 1);
  app.use(session({
    secret: process.env.SESSION_SECRET || 'dream-secret-key',
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: sessionTtl,
    },
  }));

  app.use(passport.initialize());
  app.use(passport.session());

  // Local Strategy
  passport.use(new LocalStrategy({
    usernameField: 'phone',
    passwordField: 'password'
  }, async (phone, password, done) => {
    try {
      const user = await storage.getUserByEmailOrPhone(phone);
      if (!user || !user.password) {
        return done(null, false, { message: "Неправильні дані для входу" });
      }

      if (!user.isVerified) {
        return done(null, false, { message: "Аккаунт не підтверджений" });
      }

      const isValidPassword = await comparePasswords(password, user.password);
      if (!isValidPassword) {
        return done(null, false, { message: "Неправильні дані для входу" });
      }

      return done(null, user);
    } catch (error) {
      return done(error);
    }
  }));

  // Google Strategy
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    // Handle both development and production domains
    const isDevelopment = process.env.NODE_ENV === 'development';
    const customDomain = 'dream-odessa.com';
    
    // Use localhost for development, custom domain for production
    const callbackURL = isDevelopment 
      ? `http://localhost:${process.env.PORT || 3000}/api/auth/google/callback`
      : `https://${customDomain}/api/auth/google/callback`;
    console.log('Google OAuth callback URL:', callbackURL);
    
    passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: callbackURL,
      scope: ['profile', 'email']
    }, async (accessToken, refreshToken, profile, done) => {
      try {
        let user = await storage.getUserByGoogleId(profile.id);
        
        if (!user) {
          // Create new user
          const email = profile.emails?.[0]?.value;
          const role = isAdmin(email) ? "admin" : "user";
          
          user = await storage.createUser({
            googleId: profile.id,
            email: email,
            firstName: profile.name?.givenName || '',
            lastName: profile.name?.familyName || '',
            profileImageUrl: profile.photos?.[0]?.value,
            role: role,
            isVerified: true,
          });
        }

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }));
  }

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  // Auth routes
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { phone, password, confirmPassword, firstName, lastName } = req.body;
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmailOrPhone(phone);
      if (existingUser) {
        return res.status(400).json({ message: "Користувач вже існує" });
      }

      // Generate verification code
      const verificationCode = generateVerificationCode();
      const verificationExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      // Hash password only if provided
      const hashedPassword = password ? await hashPassword(password) : null;
      
      // Role is always "user" for phone registration
      const role = "user";

      // Create user data
      const userData: any = {
        phone,
        password: hashedPassword,
        firstName,
        lastName,
        verificationCode,
        verificationExpiry,
        role,
        isVerified: false,
      };

      const user = await storage.createUser(userData);
      
      // Send verification code via Telegram
      await storage.createTelegramVerification(phone, verificationCode);
      console.log(`Telegram verification created for ${phone} with code ${verificationCode}`);

      res.status(201).json({ 
        message: "Код підтвердження надіслано", 
        userId: user.id,
        type: 'phone'
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Помилка реєстрації" });
    }
  });

  app.post('/api/auth/verify', async (req, res) => {
    try {
      const { userId, code } = req.body;
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "Користувач не знайдений" });
      }

      if (user.isVerified) {
        return res.status(400).json({ message: "Аккаунт вже підтверджений" });
      }

      if (!user.verificationCode || !user.verificationExpiry) {
        return res.status(400).json({ message: "Код підтвердження не знайдений" });
      }

      if (new Date() > user.verificationExpiry) {
        return res.status(400).json({ message: "Код підтвердження прострочений" });
      }

      if (user.verificationCode !== code) {
        return res.status(400).json({ message: "Неправильний код" });
      }

      // Verify user
      await storage.verifyUser(userId);

      req.login(user, (err) => {
        if (err) {
          console.error("Login error:", err);
          return res.status(500).json({ message: "Помилка входу" });
        }
        res.json({ message: "Аккаунт підтверджено", user });
      });
    } catch (error) {
      console.error("Verification error:", error);
      res.status(500).json({ message: "Помилка підтвердження" });
    }
  });

  app.post('/api/auth/resend-code', async (req, res) => {
    try {
      const { userId } = req.body;
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "Користувач не знайдений" });
      }

      if (user.isVerified) {
        return res.status(400).json({ message: "Аккаунт вже підтверджений" });
      }

      // Generate new verification code
      const verificationCode = generateVerificationCode();
      const verificationExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      await storage.updateVerificationCode(userId, verificationCode, verificationExpiry);

      // Send verification code
      const emailOrPhone = user.email || user.phone;
      if (emailOrPhone) {
        await sendTelegramVerification(emailOrPhone, verificationCode);
      }

      res.json({ message: "Код надіслано повторно" });
    } catch (error) {
      console.error("Resend code error:", error);
      res.status(500).json({ message: "Помилка надсилання коду" });
    }
  });

  app.post('/api/auth/login', (req, res, next) => {
    passport.authenticate('local', (err: any, user: any, info: any) => {
      if (err) {
        return res.status(500).json({ message: "Помилка сервера" });
      }
      if (!user) {
        return res.status(400).json({ message: info?.message || "Неправильні дані" });
      }
      
      req.login(user, (loginErr) => {
        if (loginErr) {
          return res.status(500).json({ message: "Помилка входу" });
        }
        res.json({ message: "Успішний вхід", user });
      });
    })(req, res, next);
  });

  // Google OAuth routes
  app.get('/api/auth/google', (req, res, next) => {
    console.log('=== GOOGLE OAUTH REQUEST RECEIVED ===');
    console.log('Headers:', req.headers);
    console.log('User Agent:', req.get('User-Agent'));
    console.log('Starting Google OAuth flow...');
    passport.authenticate('google')(req, res, next);
  });
  
  app.get('/api/auth/google/callback', (req, res, next) => {
    console.log('Google OAuth callback received:', req.query);
    
    passport.authenticate('google', (err: any, user: any, info: any) => {
      if (err) {
        console.error('Google OAuth error:', err);
        return res.redirect('/auth?error=oauth_error');
      }
      
      if (!user) {
        console.log('Google OAuth failed - no user:', info);
        return res.redirect('/auth?error=oauth_no_user');
      }
      
      req.login(user, (loginErr) => {
        if (loginErr) {
          console.error('Login error after Google OAuth:', loginErr);
          return res.redirect('/auth?error=login_error');
        }
        
        console.log('Google OAuth success for user:', user.email);
        res.redirect('/');
      });
    })(req, res, next);
  });

  app.post('/api/auth/logout', (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Помилка виходу" });
      }
      res.json({ message: "Успішний вихід" });
    });
  });

  app.get('/api/auth/user', (req, res) => {
    if (req.isAuthenticated()) {
      res.json(req.user);
    } else {
      res.status(401).json({ message: "Unauthorized" });
    }
  });

  // Telegram verification API routes
  app.get('/api/telegram/verification/:phone/:code', async (req, res) => {
    try {
      const { phone, code } = req.params;
      const verification = await storage.getTelegramVerification(phone, code);
      
      if (!verification || verification.expiresAt < new Date()) {
        return res.status(404).json({ 
          success: false, 
          message: "Код не знайдений або застарілий" 
        });
      }

      res.json({ 
        success: true, 
        verification: {
          phone: verification.phone,
          code: verification.code,
          verified: verification.verified
        }
      });
    } catch (error) {
      console.error("Get verification error:", error);
      res.status(500).json({ success: false, message: "Помилка сервера" });
    }
  });

  app.post('/api/telegram/verify', async (req, res) => {
    try {
      const { phone, code, telegramId, telegramUsername } = req.body;
      
      const success = await storage.verifyTelegramCode(phone, code, telegramId);
      if (!success) {
        return res.status(400).json({ 
          success: false, 
          message: "Неправильний код або код застарілий" 
        });
      }

      // Find user by phone and link Telegram
      const user = await storage.getUserByEmailOrPhone(phone);
      if (user) {
        await storage.linkTelegramToUser(user.id, telegramId, telegramUsername);
        
        // Mark user as verified if they completed Telegram verification
        if (!user.isVerified) {
          await storage.verifyUser(user.id);
        }
      }

      res.json({ 
        success: true, 
        message: "Telegram успішно підключено",
        telegramLinked: !!user
      });
    } catch (error) {
      console.error("Telegram verify error:", error);
      res.status(500).json({ success: false, message: "Помилка сервера" });
    }
  });

  // Google OAuth routes
  app.get('/api/auth/google', 
    passport.authenticate('google', { 
      scope: ['profile', 'email'] 
    })
  );

  app.get('/api/auth/google/callback',
    passport.authenticate('google', { failureRedirect: '/auth?error=google' }),
    (req, res) => {
      // Successful authentication, redirect to homepage
      res.redirect('/');
    }
  );
}

export const isAuthenticated: RequestHandler = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
};

export const isAdminMiddleware: RequestHandler = (req, res, next) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const user = req.user as DbUser;
  if (user.role === "admin") {
    return next();
  }
  res.status(403).json({ message: "Admin access required" });
};