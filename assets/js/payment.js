
import { supabase } from './config.js';

const form = document.getElementById('paymentForm');
const submitBtn = document.getElementById('submitBtn');
const message = document.getElementById('message');

const receiptInput = document.getElementById('receipt');
const referenceInput = document.getElementById('reference');
const dateInput = document.getElementById('paymentDate');
const preview = document.getElementById('preview');

const BUCKET = 'payment-receipts';

// Set today's date
const today = new Date();
dateInput.value =
    new Date(today.getTime() - today.getTimezoneOffset() * 60000)
    .toISOString().slice(0, 10);

function showMessage(text, type) {
    message.textContent = text;
    message.className = type;
}

// Preview selected receipt
receiptInput.addEventListener('change', () => {

    const file = receiptInput.files[0];

    if (!file) {
        preview.style.display = 'none';
        return;
    }

    const validTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
    ];

    if (!validTypes.includes(file.type)) {
        receiptInput.value = '';
        preview.style.display = 'none';
        showMessage('Please select JPG, PNG or WEBP.', 'error');
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        receiptInput.value = '';
        preview.style.display = 'none';
        showMessage('Image must be smaller than 5 MB.', 'error');
        return;
    }

    preview.src = URL.createObjectURL(file);
    preview.style.display = 'block';
});

// Submit payment
form.addEventListener('submit', async (event) => {

    event.preventDefault();

    submitBtn.disabled = true;
    submitBtn.textContent = 'Please wait...';

    let uploadedPath = null;
    let databaseSaved = false;

    try {

        // 1. Check student login
        const { data: authData, error: authError } =
            await supabase.auth.getUser();

        if (authError || !authData.user) {
            throw new Error('Please sign in first.');
        }

        const user = authData.user;

        // 2. Validate receipt
        const file = receiptInput.files[0];

        if (!file) {
            throw new Error('Please upload your CBE receipt.');
        }

        if (file.size > 5 * 1024 * 1024) {
            throw new Error('Receipt must be smaller than 5 MB.');
        }

        const allowed = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (!allowed.includes(file.type)) {
            throw new Error('Invalid receipt image format.');
        }

        // 3. Validate transaction reference
        const reference = referenceInput.value.trim();

        if (!reference) {
            throw new Error('Enter your transaction reference.');
        }

        // 4. Validate date
        const paymentDate = dateInput.value;

        if (!paymentDate) {
            throw new Error('Select your payment date.');
        }

        if (paymentDate > dateInput.valueAsDate?.toISOString?.().slice(0, 10)) {
            // Date format is validated below using local date.
        }

        const selectedDate = new Date(paymentDate + 'T00:00:00');
        const localToday = new Date();
        localToday.setHours(0, 0, 0, 0);

        if (isNaN(selectedDate.getTime()) || selectedDate > localToday) {
            throw new Error('Payment date cannot be in the future.');
        }

        // 5. Create unique storage path
        const extension = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp'
        }[file.type];

        uploadedPath =
            `${user.id}/${crypto.randomUUID()}.${extension}`;

        // 6. Upload receipt
        submitBtn.textContent = 'Uploading receipt...';

        const { error: uploadError } = await supabase.storage
            .from(BUCKET)
            .upload(uploadedPath, file, {
                contentType: file.type,
                upsert: false
            });

        if (uploadError) {
            throw uploadError;
        }

        // 7. Save payment information
        submitBtn.textContent = 'Saving payment...';

        const { error: databaseError } = await supabase
            .from('payment_submissions')
            .insert({
                user_id: user.id,
                amount: 200,
                transaction_reference: reference,
                payment_date: paymentDate,
                receipt_path: uploadedPath,
                status: 'pending'
            });

        if (databaseError) {
            throw databaseError;
        }

        databaseSaved = true;

        // 8. Show success
        showMessage(
            'Payment submitted successfully! Your payment is pending admin verification.',
            'success'
        );

        form.reset();

        dateInput.value =
            new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
            .toISOString().slice(0, 10);

        preview.removeAttribute('src');
        preview.style.display = 'none';

    } catch (error) {

        console.error('Payment submission error:', error);

        // Delete uploaded receipt if database save failed
        if (uploadedPath && !databaseSaved) {
            const { error: cleanupError } = await supabase.storage
                .from(BUCKET)
                .remove([uploadedPath]);

            if (cleanupError) {
                console.error('Receipt cleanup error:', cleanupError);
            }
        }

        showMessage(
            error.message || 'Payment submission failed.',
            'error'
        );

    } finally {

        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit for verification';
    }

});
