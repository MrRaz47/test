from flask import Flask, render_template, request, jsonify, redirect, url_for
import json
import os
from datetime import datetime
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

app = Flask(__name__)

# Konfigurasi
app.config['SECRET_KEY'] = 'your-secret-key-here'

# Pastikan folder data ada
if not os.path.exists('data'):
    os.makedirs('data')

@app.route('/')
def index():
    """Halaman utama website"""
    return render_template('index.html')

@app.route('/submit-contact', methods=['POST'])
def submit_contact():
    """Menangani form kontak"""
    try:
        # Ambil data dari form
        if request.is_json:
            data = request.get_json()
        else:
            data = {
                'nama': request.form.get('nama'),
                'email': request.form.get('email'),
                'telepon': request.form.get('telepon', ''),
                'kategori': request.form.get('kategori', ''),
                'pesan': request.form.get('pesan')
            }
        
        # Validasi data wajib
        if not data.get('nama') or not data.get('email') or not data.get('pesan'):
            return jsonify({
                'success': False,
                'message': 'Nama, email, dan pesan wajib diisi!'
            }), 400
        
        # Tambahkan timestamp dan ID
        data['timestamp'] = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        data['id'] = datetime.now().strftime('%Y%m%d%H%M%S')
        
        # Simpan ke file JSON
        contacts_file = 'data/contacts.json'
        
        # Baca data yang sudah ada
        if os.path.exists(contacts_file):
            with open(contacts_file, 'r', encoding='utf-8') as f:
                try:
                    contacts = json.load(f)
                except json.JSONDecodeError:
                    contacts = []
        else:
            contacts = []
        
        # Tambahkan data baru
        contacts.append(data)
        
        # Simpan kembali ke file
        with open(contacts_file, 'w', encoding='utf-8') as f:
            json.dump(contacts, f, ensure_ascii=False, indent=2)
        
        # Log ke console
        print(f"Pesan baru dari {data['nama']} ({data['email']}): {data['pesan'][:50]}...")
        
        # Kirim notifikasi email (opsional)
        try:
            send_email_notification(data)
        except Exception as e:
            print(f"Gagal mengirim email: {e}")
        
        return jsonify({
            'success': True,
            'message': 'Pesan berhasil dikirim! Terima kasih atas perhatian Anda.'
        })
        
    except Exception as e:
        print(f"Error dalam submit_contact: {e}")
        return jsonify({
            'success': False,
            'message': f'Terjadi kesalahan server: {str(e)}'
        }), 500

@app.route('/admin/contacts')
def view_contacts():
    """Melihat semua pesan kontak (untuk admin)"""
    try:
        contacts_file = 'data/contacts.json'
        if os.path.exists(contacts_file):
            with open(contacts_file, 'r', encoding='utf-8') as f:
                contacts = json.load(f)
            # Urutkan berdasarkan timestamp terbaru
            contacts.sort(key=lambda x: x.get('timestamp', ''), reverse=True)
            return jsonify({
                'success': True,
                'data': contacts,
                'total': len(contacts)
            })
        else:
            return jsonify({
                'success': True,
                'data': [],
                'total': 0
            })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error: {str(e)}'
        }), 500

@app.route('/admin/dashboard')
def admin_dashboard():
    """Dashboard admin sederhana"""
    try:
        contacts_file = 'data/contacts.json'
        if os.path.exists(contacts_file):
            with open(contacts_file, 'r', encoding='utf-8') as f:
                contacts = json.load(f)
        else:
            contacts = []
        
        # Statistik sederhana
        total_messages = len(contacts)
        today = datetime.now().strftime('%Y-%m-%d')
        today_messages = len([c for c in contacts if c.get('timestamp', '').startswith(today)])
        
        # Kategori pesan
        categories = {}
        for contact in contacts:
            cat = contact.get('kategori', 'Tidak dikategorikan')
            categories[cat] = categories.get(cat, 0) + 1
        
        return render_template('admin_dashboard.html', 
                             total_messages=total_messages,
                             today_messages=today_messages,
                             categories=categories,
                             recent_contacts=contacts[:10])
    except Exception as e:
        return f"Error: {str(e)}", 500

def send_email_notification(data):
    """
    Mengirim notifikasi email ke admin
    Konfigurasi email perlu disesuaikan
    """
    # Konfigurasi email - ganti dengan kredensial Anda
    SMTP_SERVER = "smtp.gmail.com"
    SMTP_PORT = 587
    EMAIL_USER = "your-email@gmail.com"  # Ganti dengan email Anda
    EMAIL_PASSWORD = "your-app-password"  # Ganti dengan app password Gmail
    ADMIN_EMAIL = "admin@smanusantara.sch.id"  # Email tujuan
    
    try:
        # Buat pesan email
        msg = MIMEMultipart()
        msg['From'] = EMAIL_USER
        msg['To'] = ADMIN_EMAIL
        msg['Subject'] = f"Pesan Baru dari Website SMA Nusantara - {data.get('kategori', 'Umum')}"
        
        # Body email
        body = f"""
        Pesan baru dari website SMA Nusantara:
        
        Nama: {data['nama']}
        Email: {data['email']}
        Telepon: {data.get('telepon', 'Tidak diisi')}
        Kategori: {data.get('kategori', 'Tidak dipilih')}
        
        Pesan:
        {data['pesan']}
        
        Dikirim pada: {data['timestamp']}
        ID Pesan: {data['id']}
        
        ---
        Pesan ini dikirim otomatis dari sistem website SMA Nusantara.
        """
        
        msg.attach(MIMEText(body, 'plain'))
        
        # Kirim email
        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        server.login(EMAIL_USER, EMAIL_PASSWORD)
        text = msg.as_string()
        server.sendmail(EMAIL_USER, ADMIN_EMAIL, text)
        server.quit()
        
        print(f"Email notifikasi berhasil dikirim untuk pesan dari {data['nama']}")
        
    except Exception as e:
        print(f"Gagal mengirim email notifikasi: {e}")
        # Jangan raise error agar form tetap bisa submit meski email gagal

@app.route('/api/stats')
def get_stats():
    """API untuk mendapatkan statistik website"""
    try:
        # Data statistik (dalam aplikasi nyata, ambil dari database)
        stats = {
            'siswa_aktif': 1250,
            'guru': 85,
            'tingkat_kelulusan': 95,
            'tahun_berpengalaman': 25,
            'prestasi_tahun_ini': 47,
            'alumni_sukses': 3420
        }
        return jsonify(stats)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.errorhandler(404)
def not_found(error):
    """Handler untuk halaman tidak ditemukan"""
    return render_template('404.html'), 404

@app.errorhandler(500)
def internal_error(error):
    """Handler untuk error server"""
    return render_template('500.html'), 500

if __name__ == '__main__':
    print("🚀 Starting SMA Nusantara Website Server...")
    print("📧 Jangan lupa konfigurasi email di fungsi send_email_notification()")
    print("🌐 Website akan berjalan di: http://localhost:5000")
    print("👨‍💼 Admin dashboard: http://localhost:5000/admin/dashboard")
    print("📊 API contacts: http://localhost:5000/admin/contacts")
    
    # Jalankan server
    app.run(debug=True, host='0.0.0.0', port=5000)