import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStripe, useElements, CardElement } from '@stripe/react-stripe-js';
import axios from 'axios';
import './payment.css';

const PaymentForm = () => {
    const stripe = useStripe();
    const elements = useElements();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [interval, setInterval] = useState('monthly');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError('');
        setSuccess(false);
        if(!stripe || !elements)
        {
            setLoading(false);
            return;
        }
        try
        {
            const { error: pmError, paymentMethod } = await stripe.createPaymentMethod({
                type: 'card',
                card: elements.getElement(CardElement),
                billing_details: { email },
            });
            if(pmError)
            {
                setError(pmError.message);
                setLoading(false);
                return;
            }

            const priceId = interval === 'monthly' ? 'price_1RrZfd3KirOKXloFwK75Uch2' : 'price_1RrZg23KirOKXloFDdYLKyDB';
            const { data } = await axios.post('http://localhost:3000/api/subscribe', {
                email,
                paymentMethodId: paymentMethod.id,
                priceId: priceId
            });
            if(data.clientSecret)
            {
                const { error: confirmError } = await stripe.confirmCardPayment(data.clientSecret);
                if(confirmError)
                {
                    setError(confirmError.message);
                    setLoading(false);
                    return;
                }
            }
            const subDetails = await axios.post('http://localhost:3000/api/subscription-details', {
                subscriptionId: data.subscriptionId
            });
            const sub = subDetails.data.subscription;
            localStorage.setItem('subscriptionId', sub.id);
            localStorage.setItem('subscriptionStatus', sub.status);
            localStorage.setItem('customerId', sub.customer.id);
            localStorage.setItem('customerEmail', sub.customer.email);
            localStorage.setItem('planId', sub.items.data[0].price.id);
            setSuccess(true);
            navigate('/dashboard');
        }
        catch(error)
        {
            setError('Subscription failed. Please try again.');
        }
        setLoading(false);
    };

    return (
        <div className="payment-container">
            <form onSubmit={handleSubmit} className="payment-form">
                <h2>Payment Form</h2>
                
                <div className="form-group">
                    <label>Email</label>
                    <input type="email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div className="billing-buttons">
                    <label>Billing Period</label>
                    <div className="button-group">
                        <button type="button" className={`billing-button ${interval === 'monthly' ? 'active' : ''}`} onClick={() => setInterval('monthly')} >
                            Monthly
                        </button>
                        <button type="button" className={`billing-button ${interval === 'annual' ? 'active' : ''}`} onClick={() => setInterval('annual')} >
                            Annual
                        </button>
                    </div>
                </div>

                <div className="form-group">
                    <label>Card Details</label>
                    <div className="card-element">
                        <CardElement options={{ hidePostalCode: false}} />
                    </div>
                </div>

                {error && <p className="error">{error}</p>}
                {success && <p className="success">Payment successful!</p>}

                <button type="submit" className="pay-btn" disabled={!stripe || loading}>
                    {loading ? 'Processing...' : `Pay $${interval === 'monthly' ? '10' : '100'}`}
                </button>
            </form>
        </div>
    );
};

export default PaymentForm;
