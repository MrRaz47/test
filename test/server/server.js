const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const validator = require('validator');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:8080',
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 requests per windowMs
    message: {
        success: false,
        message: 'Terlalu banyak pesan dikirim. Silakan coba lagi dalam 15 menit.'
    }
});

// Email transporter configuration
const createTransporter = () => {
    return nodemailer.createTransporter({
        service: 'gmail', // atau gunakan SMTP lain
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS // App Password untuk Gmail
        }
    });
};

// Validation functions
const validateContactForm = (data) => {
    const errors = [];
    
    if (!data.name || data.name.trim().length < 2) {
        errors.push('Nama harus diisi minimal 2 karakter');
    }
    
    if (!data.email || !validator.isEmail(data.email)) {
        errors.push('Email tidak valid');
    }
    
    if (!data.subject || data.subject.trim().length < 3) {
        errors.push('Subjek harus diisi minimal 3 karakter');
    }
    
    if (!data.message || data.message.trim().length < 10) {
        errors.push('Pesan harus diisi minimal 10 karakter');
    }
    
    // Sanitize data
    const sanitizedData = {
        name: validator.escape(data.name.trim()),
        email: validator.normalizeEmail(data.email),
        subject: validator.escape(data.subject.trim()),
        message: validator.escape(data.message.trim())
    };
    
    return { errors, sanitizedData };
};

// Contact form endpoint
app.post('/api/contact', contactLimiter, async (req, res) => {
    try {
        const { errors, sanitizedData } = validateContactForm(req.body);
        
        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Data tidak valid',
                errors: errors
            });
        }
        
        const { name, email, subject, message } = sanitizedData;
        
        // Create email content
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: process.env.CONTACT_EMAIL || process.env.EMAIL_USER,
            subject: `[Creative Club] ${subject}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
                        <h1 style="color: white; margin: 0;">Pesan Baru dari Website</h1>
                    </div>
                    <div style="padding: 20px; background: #f9f9f9;">
                        <h2 style="color: #333;">Detail Pesan:</h2>
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr>
                                <td style="padding: 10px; border-bottom: 1px solid #ddd; font-weight: bold;">Nama:</td>
                                <td style="padding: 10px; border-bottom: 1px solid #ddd;">${name}</td>
                            </tr>
                            <tr>
                                <td style="padding: 10px; border-bottom: 1px solid #ddd; font-weight: bold;">Email:</td>
                                <td style="padding: 10px; border-bottom: 1px solid #ddd;">${email}</td>
                            </tr>
                            <tr>
                                <td style="padding: 10px; border-bottom: 1px solid #ddd; font-weight: bold;">Subjek:</td>
                                <td style="padding: 10px; border-bottom: 1px solid #ddd;">${subject}</td>
                            </tr>
                            <tr>
                                <td style="padding: 10px; border-bottom: 1px solid #ddd; font-weight: bold;">Waktu:</td>
                                <td style="padding: 10px; border-bottom: 1px solid #ddd;">${new Date().toLocaleString('id-ID')}</td>
                            </tr>
                        </table>
                        <h3 style="color: #333; margin-top: 20px;">Pesan:</h3>
                        <div style="background: white; padding: 15px; border-radius: 5px; border-left: 4px solid #667eea;">
                            ${message.replace(/\n/g, '<br>')}
                        </div>
                    </div>
                    <div style="background: #333; color: white; padding: 15px; text-align: center;">
                        <p style="margin: 0;">Creative Club - Website Contact Form</p>
                    </div>
                </div>
            `,
            replyTo: email
        };
        
        // Auto-reply to sender
        const autoReplyOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'Terima kasih atas pesan Anda - Creative Club',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
                        <h1 style="color: white; margin: 0;">Creative Club</h1>
                    </div>
                    <div style="padding: 20px;">
                        <h2 style="color: #333;">Halo ${name},</h2>
                        <p>Terima kasih telah menghubungi Creative Club! Kami telah menerima pesan Anda dengan detail berikut:</p>
                        
                        <div style="background: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0;">
                            <p><strong>Subjek:</strong> ${subject}</p>
                            <p><strong>Waktu:</strong> ${new Date().toLocaleString('id-ID')}</p>
                        </div>
                        
                        <p>Tim kami akan meninjau pesan Anda dan memberikan respons dalam waktu 1-2 hari kerja.</p>
                        
                        <p>Jika Anda memiliki pertanyaan mendesak, Anda dapat menghubungi kami langsung melalui:</p>
                        <ul>
                            <li>WhatsApp: +62 857 7000 7000</li>
                            <li>Email: raznaldi.ramadhan@gmail.com</li>
                        </ul>
                        
                        <p>Salam hangat,<br><strong>Tim Creative Club</strong></p>
                    </div>
                    <div style="background: #333; color: white; padding: 15px; text-align: center;">
                        <p style="margin: 0;">© 2024 Creative Club. Semua hak dilindungi.</p>
                    </div>
                </div>
            `
        };
        
        // Send emails
        const transporter = createTransporter();
        
        await Promise.all([
            transporter.sendMail(mailOptions),
            transporter.sendMail(autoReplyOptions)
        ]);
        
        // Log successful contact (optional - untuk analytics)
        console.log(`New contact from: ${name} (${email}) - Subject: ${subject}`);
        
        res.json({
            success: true,
            message: 'Pesan berhasil dikirim! Kami akan segera menghubungi Anda.'
        });
        
    } catch (error) {
        console.error('Contact form error:', error);
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan server. Silakan coba lagi nanti.'
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        success: true, 
        message: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint tidak ditemukan'
    });
});

// Error handler
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    res.status(500).json({
        success: false,
        message: 'Terjadi kesalahan server'
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📧 Email service: ${process.env.EMAIL_USER ? 'Configured' : 'Not configured'}`);
});