import React, { useState } from 'react';
import { CreditCard, ShieldCheck } from 'lucide-react';
import { paymentService } from '../services/paymentService';
import { useAuth } from '../context/AuthContext';
import Button from './Button';

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      return resolve(true);
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const PaymentButton = ({ booking, onSuccess, onFailure, disabled = false }) => {
  const { user, notify } = useAuth();
  const [processing, setProcessing] = useState(false);

  const handlePayment = async () => {
    if (!booking?._id) return;
    setProcessing(true);

    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded) {
        notify('Unable to load Razorpay Checkout SDK. Check your internet connection.', 'error');
        setProcessing(false);
        return;
      }

      const orderRes = await paymentService.createOrder(booking._id);
      const { orderId, amountInPaise, currency, keyId } = orderRes.data;

      const finalKey = keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;
      if (!finalKey) {
        notify('Razorpay public key is missing in environment configuration.', 'error');
        setProcessing(false);
        return;
      }

      const options = {
        key: finalKey,
        amount: amountInPaise,
        currency: currency || 'INR',
        name: 'IMOVIES',
        description: `${booking.movie?.title || 'Movie Tickets'} (${booking.seatNumbers?.join(', ')})`,
        order_id: orderId,
        prefill: {
          name: user?.name || booking.user?.name || '',
          email: user?.email || booking.user?.email || '',
          contact: user?.phone || booking.user?.phone || '',
        },
        notes: {
          bookingCode: booking.bookingCode,
        },
        theme: {
          color: '#e11d48',
        },
        handler: async (response) => {
          try {
            const verifyRes = await paymentService.verifyPayment({
              bookingId: booking._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            notify('Payment verified and booking confirmed!', 'success');
            if (onSuccess) onSuccess(verifyRes.data);
          } catch (err) {
            const msg = err.response?.data?.message || 'Payment signature verification failed';
            notify(msg, 'error');
            if (onFailure) onFailure(msg);
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            notify('Payment window closed. Your seats remain held until the timer expires.', 'info');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (response) => {
        const reason = response.error?.description || 'Payment failed at Razorpay gateway';
        try {
          await paymentService.recordFailure({
            bookingId: booking._id,
            razorpay_order_id: orderId,
            reason,
          });
        } catch {
          // Ignore secondary error
        }
        notify(reason, 'error');
        setProcessing(false);
        if (onFailure) onFailure(reason);
      });

      rzp.open();
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not initiate payment order';
      notify(msg, 'error');
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <Button
        onClick={handlePayment}
        disabled={disabled || processing}
        size="lg"
        className="w-full gap-2"
      >
        <CreditCard size={18} />
        <span>
          {processing
            ? 'Opening Razorpay Checkout...'
            : `Pay ₹${Number(booking?.totalAmount || 0).toFixed(2)} with Razorpay`}
        </span>
      </Button>
      <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
        <ShieldCheck size={13} className="text-emerald-400" />
        <span>Server-side HMAC-SHA256 signature verification enabled</span>
      </p>
    </div>
  );
};

export default PaymentButton;
