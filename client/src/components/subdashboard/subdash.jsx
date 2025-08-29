import { useState, useEffect } from 'react'
import './subdash.css';
import { useNavigate } from 'react-router-dom';
import { Elements, useStripe, useElements, CardElement } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import axios from 'axios';

const Subdash = () => {
    const [details, setDetails] = useState(null);
    const [error, setError] = useState('');
    const [cancel, setCancel] = useState(false);

    const navigate = useNavigate();

    const handleCancel = async () => {
        try
        {
            await axios.post('http://localhost:3000/api/cancel-subscription', {
                subscriptionId: details.id,
            });
            
            const res = await axios.post('http://localhost:3000/api/subscription-details', { 
                subscriptionId: details.id 
            });
            setDetails(res.data.subscription);
            setCancel(true);
        }
        catch(error)
        {
            setError('Failed to cancel subscription');
        }
    }

    useEffect(() => {
        const fetchSubscriptionDetails = async () => {
        const storedSubscriptionData = localStorage.getItem('subscriptionData');
        if(storedSubscriptionData)
        {
            try
            {
                const subscription = JSON.parse(storedSubscriptionData);
                setDetails(subscription);
                return;
            } catch (e) {
                console.error('Error parsing stored subscription data:', e);
            }
        }
        
        const subscriptionId = localStorage.getItem('subscriptionId');
        if(!subscriptionId)
        {
            setError('No subscription found. Please verify your email first.');
            return;
        }
        
        try
        {
            const res = await axios.post('http://localhost:3000/api/subscription-details', { subscriptionId });
            setDetails(res.data.subscription);
        }
        catch(error)
        {
            setError('Failed to fetch subscription details');
        }
    };

  fetchSubscriptionDetails();
}, []);


    if(error)
    {
        return <div className='subdash-container'>{error}</div>;
    }
    if(!details)
    {
        return (
          <div className='subdash-container'>
            <div className='loading-spinner'>
              <div className='spinner'></div>
              <div className='loading-text'>Loading subscription details...</div>
            </div>
          </div>
        );
    }

  return (
    <div className='subdash-container'>
      <div className='subdash-content'>
        <div className='subscription-details'>
          <h3>Subscription Details</h3>
          <div className='detail-item'>
            <strong>Subscription ID:</strong> {details.id}
          </div>
          <div className='detail-item'>
            <strong>Status:</strong> 
            <span className={`status ${details.status}`}>
              {details.status}
              {details.cancel_at_period_end && details.status === 'active' ? ' (Canceling at period end)' : ''}
            </span>
          </div>
          <div className='detail-item'>
            <strong>Customer ID:</strong> {typeof details.customer === 'string' ? details.customer : details.customer?.id}
          </div>
          <div className='detail-item'>
            <strong>Customer Email:</strong> {typeof details.customer === 'string' ? 'N/A' : details.customer?.email}
          </div>
          {details.items?.data?.[0] && (
            <div className='detail-item'>
              <strong>Plan:</strong> {details.items.data[0].price.nickname || details.items.data[0].price.id}
            </div>
          )}
        </div>

        <div className='subdash-actions'>
          <button 
            className='cancel-btn' 
            onClick={handleCancel} 
            disabled={details.status === 'canceled' || details.cancel_at_period_end}
          >
            {details.status === 'canceled' ? 'Subscription Canceled' : 
             details.cancel_at_period_end ? 'Cancellation Scheduled' : 
             'Cancel Subscription'}
          </button>
          
          <button 
            className='back-btn' 
            onClick={() => navigate('/payment')}
          >
            Back to Payment
          </button>
        </div>

        {(details.cancel_at_period_end || details.status === 'canceled') && (
          <div className='cancel-message'>
            <p>Your subscription has been canceled and will end at the current period.</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Subdash;