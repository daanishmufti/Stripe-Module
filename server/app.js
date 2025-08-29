const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const stripe = require('stripe')('Your Stripe Address Here'); 

app.post('/api/pay', async (req, res) => {
    try
    {
        const { email, interval } = req.body;
        let amount = 1000; 
        if(interval === 'annual')
        {
            amount = 10000;
        }
        const paymentIntent = await stripe.paymentIntents.create({
            amount,
            currency: 'usd',
            metadata: { integration_check: 'accept_a_payment', interval: interval || 'monthly' },
            receipt_email: email,
        });
        res.status(200).json({ clientSecret: paymentIntent.client_secret });
    }
    catch(error)
    {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/subscribe', async (req, res) => {
  try
  {
    const { email, paymentMethodId, priceId } = req.body;
    console.log('Received subscription request:', { email, paymentMethodId, priceId });

    let customer = (await stripe.customers.list({ email, limit: 1 })).data[0];
    if(!customer)
    {
      console.log('Creating new customer...');
      customer = await stripe.customers.create({ email });
      console.log('Customer created:', customer.id);
    }
    else
    {
      console.log('Found existing customer:', customer.id);
    }

    console.log('Attaching payment method...');
    await stripe.paymentMethods.attach(paymentMethodId, { customer: customer.id });
    console.log('Payment method attached successfully');

    console.log('Setting default payment method...');
    await stripe.customers.update(customer.id, {
      invoice_settings: { default_payment_method: paymentMethodId }
    });
    console.log('Default payment method set');
    console.log('Creating subscription...');
    const subscription = await stripe.subscriptions.create({
      customer: customer.id,
      items: [{ price: priceId }],
      default_payment_method: paymentMethodId,
      expand: ['latest_invoice.payment_intent'],
    });
    console.log('Subscription created:', subscription.id);
    console.log('Latest invoice:', subscription.latest_invoice);

    res.status(200).json({
      subscriptionId: subscription.id,
      clientSecret: subscription.latest_invoice?.payment_intent?.client_secret || null,
    });
  } catch (error) {
    console.log('Stripe error details:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/subscription-details', async (req, res) => {
  try
  {
    const { subscriptionId } = req.body;
    console.log('Fetching subscription details for:', subscriptionId);
    
    const subscription = await stripe.subscriptions.retrieve(subscriptionId, {
      expand: ['items.data.price', 'customer']
    });
    
    console.log('Subscription retrieved:', subscription.id);
    res.status(200).json({ subscription });
  }
  catch(error)
  {
    console.log('Error fetching subscription:', error.message);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/cancel-subscription', async (req, res) => {
    try
    {
        const { subscriptionId } = req.body;
        const canceled = await stripe.subscriptions.cancel(subscriptionId);
        res.status(200).json({ canceled });
    }
    catch(error)
    {
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});