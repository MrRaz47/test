// Global Variables
let currentSection = 'beranda';
let isLoading = false;

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeWebsite();
    setupEventListeners();
    animateStatsOnScroll();
    setupFormValidation();
});

// Initialize Website
function initializeWebsite() {
    console.log('🚀 SMA Nusantara Website Initialized');
    
    // Show loading overlay briefly
    showLoading();
    setTimeout(hideLoading, 1000);
    
    // Initialize active section
    showSection('beranda');
    
    // Setup smooth scrolling
    setupSmoothScrolling();
    
    // Setup intersection observers
    setupIntersectionObservers();
}

// Setup Event Listeners
function setupEventListeners() {
    // Contact form submission
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', handleContactFormSubmit);
    }
    
    // Mobile menu toggle
    const mobileToggle = document.querySelector('.mobile-menu-toggle');
    if (mobileToggle) {
        mobileToggle.addEventListener('click', toggleMobileMenu);
    }
    
    // Window resize handler
    window.addEventListener('resize', handleWindowResize);
    
    // Scroll handler for header
    window.addEventListener('scroll', handleScroll);
    
    // Card hover effects
    setupCardHoverEffects();
}

// Navigation Functions
function showSection(sectionName) {
    // Hide all sections
    const sections = document.querySelectorAll('.section');
    sections.forEach(section => {
        section.classList.remove('active');
    });
    
    // Show selected section
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.add('active');
        currentSection = sectionName;
    }
    
    // Update navigation
    updateNavigation(sectionName);
    
    // Scroll to top smoothly
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    // Close mobile menu if open
    closeMobileMenu();
    
    // Track section view (for analytics)
    trackSectionView(sectionName);
}

function updateNavigation(activeSectionName) {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.classList.remove('active');
        
        // Check if this link corresponds to the active section
        const linkText = link.textContent.toLowerCase();
        if ((linkText === 'beranda' && activeSectionName === 'beranda') ||
            (linkText === 'profil' && activeSectionName === 'profil') ||
            (linkText === 'akademik' && activeSectionName === 'akademik') ||
            (linkText === 'fasilitas' && activeSectionName === 'fasilitas') ||
            (linkText === 'kontak' && activeSectionName === 'kontak')) {
            link.classList.add('active');
        }
    });
}

// Mobile Menu Functions
function toggleMobileMenu() {
    const nav = document.querySelector('nav');
    const toggle = document.querySelector('.mobile-menu-toggle');
    
    nav.classList.toggle('active');
    toggle.classList.toggle('active');
}

function closeMobileMenu() {
    const nav = document.querySelector('nav');
    const toggle = document.querySelector('.mobile-menu-toggle');
    
    nav.classList.remove('active');
    toggle.classList.remove('active');
}

// Contact Form Functions
async function handleContactFormSubmit(e) {
    e.preventDefault();
    
    if (isLoading) return;
    
    const form = e.target;
    const submitBtn = document.getElementById('submitBtn');
    const successMessage = document.getElementById('successMessage');
    const errorMessage = document.getElementById('errorMessage');
    
    // Validate form
    if (!validateContactForm(form)) {
        return;
    }
    
    // Show loading state
    setFormLoading(true);
    
    try {
        // Get form data
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        // Submit to server
        const response = await fetch('/submit-contact', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Show success message
            showMessage(successMessage, result.message);
            
            // Reset form
            form.reset();
            
            // Hide success message after 5 seconds
            setTimeout(() => {
                hideMessage(successMessage);
            }, 5000);
            
            // Track successful submission
            trackFormSubmission('success');
            
        } else {
            throw new Error(result.message || 'Terjadi kesalahan saat mengirim pesan');
        }
        
    } catch (error) {
        console.error('Form submission error:', error);
        
        // Show error message
        const errorText = document.getElementById('errorText');
        errorText.textContent = error.message;
        showMessage(errorMessage);
        
        // Hide error message after 5 seconds
        setTimeout(() => {
            hideMessage(errorMessage);
        }, 5000);
        
        // Track failed submission
        trackFormSubmission('error', error.message);
        
    } finally {
        setFormLoading(false);
    }
}

function validateContactForm(form) {
    const nama = form.nama.value.trim();
    const email = form.email.value.trim();
    const pesan = form.pesan.value.trim();
    
    // Basic validation
    if (!nama || nama.length < 2) {
        showFormError('Nama harus diisi minimal 2 karakter');
        return false;
    }
    
    if (!email || !isValidEmail(email)) {
        showFormError('Email tidak valid');
        return false;
    }
    
    if (!pesan || pesan.length < 10) {
        showFormError('Pesan harus diisi minimal 10 karakter');
        return false;
    }
    
    return true;
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function showFormError(message) {
    const errorMessage = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');
    
    errorText.textContent = message;
    showMessage(errorMessage);
    
    setTimeout(() => {
        hideMessage(errorMessage);
    }, 3000);
}

function setFormLoading(loading) {
    isLoading = loading;
    const submitBtn = document.getElementById('submitBtn');
    
    if (loading) {
        submitBtn.classList.add('loading');
        submitBtn.disabled = true;
    } else {
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;
    }
}

function showMessage(messageElement, customText = null) {
    if (customText) {
        const textElement = messageElement.querySelector('.success-text, .error-text');
        if (textElement) {
            textElement.innerHTML = customText;
        }
    }
    
    messageElement.style.display = 'flex';
    messageElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideMessage(messageElement) {
    messageElement.style.display = 'none';
}

// Animation Functions
function animateStatsOnScroll() {
    const observerOptions = {
        threshold: 0.5,
        rootMargin: '0px 0px -100px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const statNumbers = entry.target.querySelectorAll('.stat-number');
                statNumbers.forEach(stat => {
                    animateNumber(stat);
                });
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    const statsSection = document.querySelector('.stats');
    if (statsSection) {
        observer.observe(statsSection);
    }
}

function animateNumber(element) {
    const target = parseInt(element.getAttribute('data-target')) || parseInt(element.textContent.replace(/\D/g, ''));
    const isPercentage = element.textContent.includes('%');
    const duration = 2000; // 2 seconds
    const increment = target / (duration / 16); // 60fps
    
    let current = 0;
    
    const timer = setInterval(() => {
        current += increment;
        
        if (current >= target) {
            current = target;
            clearInterval(timer);
        }
        
        const displayValue = Math.floor(current);
        element.textContent = isPercentage ? displayValue + '%' : displayValue.toLocaleString();
    }, 16);
}

// Smooth Scrolling Setup
function setupSmoothScrolling() {
    // Add smooth scrolling to all internal links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Intersection Observers Setup
function setupIntersectionObservers() {
    // Fade in animation for cards
    const cardObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, { threshold: 0.1 });
    
    // Observe all cards
    document.querySelectorAll('.card').forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        cardObserver.observe(card);
    });
}

// Card Hover Effects
function setupCardHoverEffects() {
    document.querySelectorAll('.card').forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-8px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0) scale(1)';
        });
    });
}

// Scroll Handler
function handleScroll() {
    const header = document.querySelector('header');
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    
    // Add/remove scrolled class to header
    if (scrollTop > 100) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
}

// Window Resize Handler
function handleWindowResize() {
    // Close mobile menu on resize to desktop
    if (window.innerWidth > 768) {
        closeMobileMenu();
    }
}

// Utility Functions
function showLoading() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        loadingOverlay.style.display = 'flex';
    }
}

function hideLoading() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        loadingOverlay.style.display = 'none';
    }
}

function openMap() {
    // Open Google Maps with school location
    const address = encodeURIComponent('Jl. Pendidikan No. 123, Jakarta Selatan 12345');
    const url = `https://www.google.com/maps/search/?api=1&query=${address}`;
    window.open(url, '_blank');
}

// Form Validation Setup
function setupFormValidation() {
    const inputs = document.querySelectorAll('input, textarea, select');
    
    inputs.forEach(input => {
        input.addEventListener('blur', function() {
            validateField(this);
        });
        
        input.addEventListener('input', function() {
            clearFieldError(this);
        });
    });
}

function validateField(field) {
    const value = field.value.trim();
    const fieldName = field.name;
    
    // Remove existing error styling
    clearFieldError(field);
    
    // Validate based on field type
    switch(fieldName) {
        case 'nama':
            if (!value || value.length < 2) {
                showFieldError(field, 'Nama minimal 2 karakter');
                return false;
            }
            break;
            
        case 'email':
            if (!value) {
                showFieldError(field, 'Email wajib diisi');
                return false;
            } else if (!isValidEmail(value)) {
                showFieldError(field, 'Format email tidak valid');
                return false;
            }
            break;
            
        case 'telepon':
            if (value && !/^[\d\s\-\+\(\)]+$/.test(value)) {
                showFieldError(field, 'Format nomor telepon tidak valid');
                return false;
            }
            break;
            
        case 'pesan':
            if (!value || value.length < 10) {
                showFieldError(field, 'Pesan minimal 10 karakter');
                return false;
            }
            break;
    }
    
    return true;
}

function showFieldError(field, message) {
    field.style.borderColor = '#dc3545';
    
    // Create or update error message
    let errorElement = field.parentNode.querySelector('.field-error');
    if (!errorElement) {
        errorElement = document.createElement('div');
        errorElement.className = 'field-error';
        errorElement.style.color = '#dc3545';
        errorElement.style.fontSize = '0.8rem';
        errorElement.style.marginTop = '5px';
        field.parentNode.appendChild(errorElement);
    }
    
    errorElement.textContent = message;
}

function clearFieldError(field) {
    field.style.borderColor = '#ddd';
    
    const errorElement = field.parentNode.querySelector('.field-error');
    if (errorElement) {
        errorElement.remove();
    }
}

// Analytics/Tracking Functions (for future implementation)
function trackSectionView(sectionName) {
    // Implement analytics tracking here
    console.log(`Section viewed: ${sectionName}`);
}

function trackFormSubmission(status, error = null) {
    // Implement form submission tracking here
    console.log(`Form submission: ${status}`, error);
}

// API Functions
async function fetchStats() {
    try {
        const response = await fetch('/api/stats');
        const stats = await response.json();
        updateStatsDisplay(stats);
    } catch (error) {
        console.error('Failed to fetch stats:', error);
    }
}

function updateStatsDisplay(stats) {
    // Update stats numbers if API provides different values
    const statElements = document.querySelectorAll('.stat-number');
    
    if (stats.siswa_aktif) {
        statElements[0].setAttribute('data-target', stats.siswa_aktif);
    }
    if (stats.guru) {
        statElements[1].setAttribute('data-target', stats.guru);
    }
    if (stats.tingkat_kelulusan) {
        statElements[2].setAttribute('data-target', stats.tingkat_kelulusan);
    }
    if (stats.tahun_berpengalaman) {
        statElements[3].setAttribute('data-target', stats.tahun_berpengalaman);
    }
}

// Error Handling
window.addEventListener('error', function(e) {
    console.error('JavaScript Error:', e.error);
    // Implement error reporting here
});

window.addEventListener('unhandledrejection', function(e) {
    console.error('Unhandled Promise Rejection:', e.reason);
    // Implement error reporting here
});

// Performance Monitoring
window.addEventListener('load', function() {
    // Log page load time
    const loadTime = performance.now();
    console.log(`Page loaded in ${Math.round(loadTime)}ms`);
});

// Export functions for testing (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        showSection,
        validateContactForm,
        isValidEmail,
        animateNumber
    };
}