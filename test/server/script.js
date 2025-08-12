// Contact form submission dengan backend integration
document.getElementById('contact-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const form = this;
    const formData = new FormData(form);
    const submitButton = form.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.innerHTML;
    
    // Show loading state
    submitButton.innerHTML = `
        <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        Mengirim...
    `;
    submitButton.disabled = true;
    
    try {
        // Prepare data
        const data = {
            name: formData.get('name'),
            email: formData.get('email'),
            subject: formData.get('subject'),
            message: formData.get('message')
        };
        
        // Send to backend
        const response = await fetch('http://localhost:3000/api/contact', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Show success message
            const originalHTML = form.innerHTML;
            form.innerHTML = `
                <div class="text-center py-8">
                    <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg class="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                        </svg>
                    </div>
                    <h3 class="text-xl font-bold text-gray-800 mb-2">Pesan Terkirim!</h3>
                    <p class="text-gray-600 mb-4">${result.message}</p>
                    <button onclick="resetForm()" class="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors">
                        Kirim Pesan Lain
                    </button>
                </div>
            `;
            window.originalFormHTML = originalHTML;
        } else {
            // Show error message
            showFormError(result.message, result.errors);
            submitButton.innerHTML = originalButtonText;
            submitButton.disabled = false;
        }
        
    } catch (error) {
        console.error('Error:', error);
        showFormError('Terjadi kesalahan jaringan. Silakan coba lagi.');
        submitButton.innerHTML = originalButtonText;
        submitButton.disabled = false;
    }
});

// Show form error function
function showFormError(message, errors = []) {
    const form = document.getElementById('contact-form');
    const errorDiv = document.createElement('div');
    errorDiv.className = 'bg-red-50 border border-red-200 rounded-lg p-4 mb-6';
    errorDiv.innerHTML = `
        <div class="flex">
            <svg class="w-5 h-5 text-red-400 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"></path>
            </svg>
            <div>
                <h4 class="text-red-800 font-semibold">${message}</h4>
                ${errors.length > 0 ? `<ul class="text-red-700 text-sm mt-2 list-disc list-inside">${errors.map(error => `<li>${error}</li>`).join('')}</ul>` : ''}
            </div>
        </div>
    `;
    
    // Remove existing error messages
    const existingError = form.querySelector('.bg-red-50');
    if (existingError) {
        existingError.remove();
    }
    
    // Insert error message at the top of form
    form.insertBefore(errorDiv, form.firstChild);
    
    // Auto remove error after 5 seconds
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.remove();
        }
    }, 5000);
}