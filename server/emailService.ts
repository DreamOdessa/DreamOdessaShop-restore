import nodemailer from "nodemailer";

export class EmailService {
  private transporter!: nodemailer.Transporter;

  constructor() {
    // Configure transporter based on environment
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      // Use real SMTP settings when provided
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: parseInt(process.env.SMTP_PORT || "587"),
        secure: false, // Use TLS
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      console.log('📧 Real SMTP configured with:', process.env.SMTP_HOST);
    } else {
      // Development: Create test account
      this.createTestAccount();
    }
  }

  private async createTestAccount() {
    try {
      // Create test account with Ethereal Email
      const testAccount = await nodemailer.createTestAccount();
      
      this.transporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      
      console.log('📧 Test email account created:');
      console.log('   User:', testAccount.user);
      console.log('   Pass:', testAccount.pass);
    } catch (error) {
      console.error('Failed to create test account, using console logging instead');
      // Fallback: no transporter, will log to console
      this.transporter = null as any;
    }
  }

  async sendVerificationCode(email: string, code: string): Promise<boolean> {
    // Fallback for development if email service is not available
    if (!this.transporter) {
      console.log('\n📧 EMAIL VERIFICATION CODE 📧');
      console.log('================================');
      console.log(`To: ${email}`);
      console.log(`Code: ${code}`);
      console.log('================================\n');
      return true;
    }

    try {
      const mailOptions = {
        from: process.env.FROM_EMAIL || '"Dream Shop" <noreply@dream-odessa.com>',
        to: email,
        subject: "Підтвердження email - Dream Shop",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">Dream Shop</h1>
              <p style="color: white; margin: 10px 0 0 0; opacity: 0.9;">Підтвердження електронної пошти</p>
            </div>
            
            <div style="background: white; padding: 30px; border-radius: 10px; margin-top: 20px; border: 1px solid #e1e5e9;">
              <h2 style="color: #333; margin: 0 0 20px 0;">Ваш код підтвердження</h2>
              
              <p style="color: #666; line-height: 1.6; margin-bottom: 30px;">
                Ласкаво просимо до Dream Shop! Щоб підтвердити вашу електронну пошту, використайте код нижче:
              </p>
              
              <div style="background: #f8f9fa; border: 2px dashed #dee2e6; padding: 20px; border-radius: 8px; text-align: center; margin: 30px 0;">
                <div style="font-size: 32px; font-weight: bold; color: #495057; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                  ${code}
                </div>
              </div>
              
              <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
                Введіть цей код на сторінці підтвердження email у вашому профілі.
              </p>
              
              <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 6px; margin: 20px 0;">
                <p style="color: #856404; margin: 0; font-size: 14px;">
                  <strong>Важливо:</strong> Цей код дійсний протягом 15 хвилин. Якщо ви не запитували підтвердження email, проігноруйте цей лист.
                </p>
              </div>
              
              <p style="color: #666; line-height: 1.6; margin-top: 30px; font-size: 14px;">
                З повагою,<br>
                Команда Dream Shop
              </p>
            </div>
            
            <div style="text-align: center; padding: 20px; color: #6c757d; font-size: 12px;">
              <p>© 2025 Dream Shop. Всі права захищені.</p>
              <p>Цей лист був надісланий автоматично, будь ласка, не відповідайте на нього.</p>
            </div>
          </div>
        `,
        text: `
Підтвердження email - Dream Shop

Ваш код підтвердження: ${code}

Введіть цей код на сторінці підтвердження email у вашому профілі.

Важливо: Цей код дійсний протягом 15 хвилин. Якщо ви не запитували підтвердження email, проігноруйте цей лист.

З повагою,
Команда Dream Shop
        `,
      };

      const info = await this.transporter.sendMail(mailOptions);
      
      // In development, log the preview URL
      if (process.env.NODE_ENV !== 'production') {
        console.log("Email sent!");
        console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
      }
      
      return true;
    } catch (error) {
      console.error("Error sending email:", error);
      return false;
    }
  }
}

export const emailService = new EmailService();