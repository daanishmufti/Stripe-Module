import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import PaymentForm from './components/payment/payment'
import Subdash from './components/subdashboard/subdash'
import './App.css'
import { Elements } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'

const stripePromise = loadStripe('pk_test_51RrCHm3KirOKXloFawTGT7P2ZGdRINJ53ZZTmwSuLY7hUkS4YnqR3Oh67aebaLuROj9syuGRWRZ3ZBg8QEcw0RLN00uXxLXKd4');

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Navigate to="/payment" replace />} />
          <Route path="/payment" element={
            <Elements stripe={stripePromise}>
              <PaymentForm />
            </Elements>
          } />
          <Route path="/dashboard" element={<Subdash />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App
