/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate 
} from 'react-router-dom';
import { db, auth, doc, getDoc, setDoc, serverTimestamp, onAuthStateChanged } from './firebase';
import { Toaster } from 'sonner';
import { User } from 'firebase/auth';

// Components
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Scan from './screens/Scan';
import History from './screens/History';
import ProductList from './components/ProductList';
import Sales from './components/Sales';
import Suppliers from './components/Suppliers';
import Reorder from './components/Reorder';
import Auth from './components/Auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [shopInitialized, setShopInitialized] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      
      if (currentUser) {
        // Initialize shop for new users
        try {
          const shopRef = doc(db, 'shops', currentUser.uid);
          const shopDoc = await getDoc(shopRef);
          
          if (!shopDoc.exists()) {
            await setDoc(shopRef, {
              ownerName: currentUser.displayName || 'The Utilitarian Sovereign',
              shopName: 'Duka Premium',
              phone: currentUser.phoneNumber || '+256 700 000 000',
              location: 'Kampala, Uganda',
              createdAt: serverTimestamp(),
              subscriptionStatus: 'premium'
            });
          }
          setShopInitialized(true);
        } catch (error) {
          console.error('Error initializing shop:', error);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-duka-teal to-duka-emerald flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 text-white animate-spin mx-auto" />
          <p className="text-white font-black tracking-[0.3em] uppercase text-[10px]">Duka Premium Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Router>
        <Toaster position="top-center" richColors closeButton />
        <Routes>
          {!user ? (
            <>
              <Route path="/auth" element={<Auth />} />
              <Route path="*" element={<Navigate to="/auth" replace />} />
            </>
          ) : (
            <Route element={<Layout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/scan" element={<Scan />} />
              <Route path="/history" element={<History />} />
              <Route path="/products" element={<ProductList />} />
              <Route path="/sales" element={<Sales />} />
              <Route path="/suppliers" element={<Suppliers />} />
              <Route path="/reorder" element={<Reorder />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          )}
        </Routes>
      </Router>
    </ErrorBoundary>
  );
}
