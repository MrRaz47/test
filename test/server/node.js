// server.js - Main server file
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const validator = require('validator');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:8080',
    credentials: true
}));

// Rate limiting
const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 requests per windowMs
    message: {
        error: 'Terlalu banyak pesan dikirim. Silakan coba lagi dalam 15 menit.'
    }
});

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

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

// Validation function
const validateContactForm = (data) => {
    const errors = [];
    
    if (!data.name || data.name.trim().length < 2) {
        errors.push('Nama harus diisi minimal 2 karakter');
    }
    
    if (!data.email || !validator.isEmail(data.email)) {
        errors.push('Email tidak valid');
    }
    
    if (!data.subject || data.subject.trim().length < 1) {
        errors.push('Subjek harus dipilih');
    }
    
    if (!data.message || data.message.trim().length < 10) {
        errors.push('Pesan harus diisi minimal 10 karakter');
    }
    
    // Sanitize data
    data.name = validator.escape(data.name.trim());
    data.email = validator.normalizeEmail(data.email);
    data.subject = validator.escape(data.subject.trim());
    data.message = validator.escape(data.message.trim());
    
    return { errors, data };
};

// Contact form endpoint
app.post('/api/contact', contactLimiter, async (req, res) => {
    try {
        const { errors, data } = validateContactForm(req.body);
        
        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Data tidak valid',
                errors: errors
            });
        }
        
        const transporter = createTransporter();
        
        // Email to admin
        const adminMailOptions = {
            from: process.env.EMAIL_USER,
            to: process.env.ADMIN_EMAIL || 'raznaldi.ramadhan@gmail.com',
            subject: `[Creative Club] Pesan Baru: ${data.subject}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
                        <h1 style="color: white; margin: 0;">Creative Club</h1>
                        <p style="color: white; margin: 5px 0;">Pesan Baru dari Website</p>
                    </div>
                    
                    <div style="padding: 20px; background: #f9f9f9;">
                        <h2 style="color: #333; margin-bottom: 20px;">Detail Pesan</h2>
                        
                        <div style="background: white; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
                            <strong>Nama:</strong> ${data.name}
                        </div>
                        
                        <div style="background: white; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
                            <strong>Email:</strong> ${data.email}
                        </div>
                        
                        <div style="background: white; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
                            <strong>Subjek:</strong> ${data.subject}
                        </div>
                        
                        <div style="background: white; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
                            <strong>Pesan:</strong><br>
                            ${data.message.replace(/\n/g, '<br>')}
                        </div>
                        
                        <div style="background: white; padding: 15px; border-radius: 8px;">
                            <strong>Waktu:</strong> ${new Date().toLocaleString('id-ID')}
                        </div>
                    </div>
                    
                    <div style="padding: 20px; text-align: center; background: #333; color: white;">
                        <p style="margin: 0;">Creative Club - Komunitas Kreatif</p>
                    </div>
                </div>
            `
        };
        
        // Auto-reply email to sender
        const replyMailOptions = {
            from: process.env.EMAIL_USER,
            to: data.email,
            subject: 'Terima kasih telah menghubungi Creative Club',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
                        <h1 style="color: white; margin: 0;">Creative Club</h1>
                        <p style="color: white; margin: 5px 0;">Terima Kasih!</p>
                    </div>
                    
                    <div style="padding: 20px;">
                        <h2 style="color: #333;">Halo ${data.name},</h2>
                        
                        <p>Terima kasih telah menghubungi Creative Club. Kami telah menerima pesan Anda dengan detail berikut:</p>
                        
                        <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
                            <strong>Subjek:</strong> ${data.subject}<br>
                            <strong>Waktu:</strong> ${new Date().toLocaleString('id-ID')}
                        </div>
                        
                        <p>Tim kami akan meninjau pesan Anda dan memberikan respons dalam 1-2 hari kerja. Jika ada pertanyaan mendesak, Anda dapat menghubungi kami langsung melalui WhatsApp di +62 857 7000 7000.</p>
                        
                        <div style="background: #e3f2fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
                            <h3 style="color: #1976d2; margin-top: 0;">Ikuti Kami</h3>
                            <p style="margin-bottom: 0;">Jangan lupa untuk mengikuti media sosial kami untuk mendapatkan update terbaru tentang proyek dan kegiatan Creative Club!</p>
                        </div>
                        
                        <p>Salam kreatif,<br><strong>Tim Creative Club</strong></p>
                    </div>
                    
                    <div style="padding: 20px; text-align: center; background: #333; color: white;">
                        <p style="margin: 0;">Creative Club - Komunitas Kreatif</p>
                        <p style="margin: 5px 0; font-size: 14px;">Jl. Sukasari No. 47 Ds. Sindanglaya, Kec. Cipanas, Kab. Cianjur 43253</p>
                    </div>
                </div>
            `
        };
        
        // Send emails
        await transporter.sendMail(adminMailOptions);
        await transporter.sendMail(replyMailOptions);
        
        // Log successful submission
        console.log(`[${new Date().toISOString()}] Contact form submitted by: ${data.name} (${data.email})`);
        
        res.status(200).json({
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
    res.status(200).json({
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

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📧 Email service: ${process.env.EMAIL_USER ? 'Configured' : 'Not configured'}`);
});

module.exports = app;
