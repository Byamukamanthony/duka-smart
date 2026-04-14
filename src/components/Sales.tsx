/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  ShoppingCart, 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  CheckCircle2, 
  Loader2,
  Package,
  TrendingUp,
  History,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  X,
  Camera
} from 'lucide-react';
import { 
  db, 
  auth,
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  writeBatch, 
  doc, 
  increment,
  handleFirestoreError,
  OperationType,
  limit,
  Timestamp
} from '../firebase';
import { Product, Transaction } from '../types';
import { UGANDA_CURRENCY } from '../constants';
import { toast } from 'sonner';
import { format } from 'date-fns';
import BarcodeScanner from './BarcodeScanner';
import { cn } from '../lib/utils';

export default function Sales() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewSale, setShowNewSale] = useState(false);
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month'>('today');

  // New Sale State
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  useEffect(() => {
    const shopId = auth.currentUser?.uid;
    if (!shopId) return;
    
    // Listen for transactions
    const transactionsRef = collection(db, 'shops', shopId, 'transactions');
    const q = query(transactionsRef, orderBy('createdAt', 'desc'), limit(50));
    const unsubscribeTransactions = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
      setTransactions(data);
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, `shops/${shopId}/transactions`));

    // Listen for products (for new sale)
    const productsRef = collection(db, 'shops', shopId, 'products');
    const pq = query(productsRef, orderBy('name', 'asc'));
    const unsubscribeProducts = onSnapshot(pq, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, `shops/${shopId}/products`));

    return () => {
      unsubscribeTransactions();
      unsubscribeProducts();
    };
  }, []);

  const totalSales = transactions
    .filter(t => t.type === 'sale')
    .reduce((sum, t) => sum + t.totalValue, 0);

  // Cart Functions
  const addToCart = (product: Product) => {
    if (product.currentStock <= 0) {
      toast.error('Out of stock!');
      return;
    }
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.currentStock) {
          toast.error('Not enough stock!');
          return prev;
        }
        return prev.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => {
      const item = prev.find(i => i.product.id === productId);
      if (!item) return prev;
      const newQty = item.quantity + delta;
      if (newQty <= 0) return prev.filter(i => i.product.id !== productId);
      if (newQty > item.product.currentStock) {
        toast.error('Not enough stock!');
        return prev;
      }
      return prev.map(i => i.product.id === productId ? { ...i, quantity: newQty } : i);
    });
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsCheckingOut(true);
    const shopId = auth.currentUser?.uid;
    if (!shopId) return;

    const batch = writeBatch(db);
    try {
      for (const item of cart) {
        const txRef = doc(collection(db, 'shops', shopId, 'transactions'));
        batch.set(txRef, {
          type: 'sale',
          productId: item.product.id,
          productName: item.product.name,
          quantity: item.quantity,
          unitPrice: item.product.sellingPrice,
          totalValue: item.product.sellingPrice * item.quantity,
          createdAt: serverTimestamp()
        });
        const productRef = doc(db, 'shops', shopId, 'products', item.product.id);
        batch.update(productRef, {
          currentStock: increment(-item.quantity),
          updatedAt: serverTimestamp()
        });
      }
      await batch.commit();
      setCart([]);
      setShowNewSale(false);
      toast.success('Sale recorded successfully!');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `shops/${shopId}/transactions`);
    } finally {
      setIsCheckingOut(false);
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.barcode?.includes(searchTerm)
  );

  const cartTotal = cart.reduce((sum, item) => sum + (item.product.sellingPrice * item.quantity), 0);

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="bg-duka-teal p-8 rounded-[2.5rem] text-white relative overflow-hidden">
        <div className="relative z-10 space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] opacity-70">Total Revenue</p>
            <div className="px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold">Today</div>
          </div>
          
          <div className="space-y-1">
            <p className="text-5xl font-black tracking-tighter">
              {UGANDA_CURRENCY} {totalSales.toLocaleString()}
            </p>
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold">
              <TrendingUp className="w-4 h-4" />
              <span>+12.5% from yesterday</span>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-bold opacity-50 uppercase tracking-wider mb-1">Transactions</p>
              <p className="text-xl font-black">{transactions.filter(t => t.type === 'sale').length}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold opacity-50 uppercase tracking-wider mb-1">Avg. Sale</p>
              <p className="text-xl font-black">
                {UGANDA_CURRENCY} {transactions.length > 0 ? Math.round(totalSales / (transactions.filter(t => t.type === 'sale').length || 1)).toLocaleString() : 0}
              </p>
            </div>
          </div>
        </div>

        {/* Decorative Circles */}
        <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/5 rounded-full blur-2xl" />
        <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-duka-orange/10 rounded-full blur-2xl" />
      </div>

      {/* Quick Actions */}
      <div className="flex gap-4">
        <button 
          onClick={() => setShowNewSale(true)}
          className="flex-1 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-center gap-3 group hover:border-duka-teal transition-all"
        >
          <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all">
            <Plus className="w-5 h-5" />
          </div>
          <span className="text-xs font-black text-duka-ink uppercase tracking-widest">New Sale</span>
        </button>
        <button className="flex-1 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-center gap-3 group hover:border-duka-teal transition-all">
          <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 group-hover:bg-duka-teal group-hover:text-white transition-all">
            <Filter className="w-5 h-5" />
          </div>
          <span className="text-xs font-black text-duka-ink uppercase tracking-widest">Filter</span>
        </button>
      </div>

      {/* Transaction List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-lg font-extrabold text-duka-ink">Recent Activity</h2>
          <button className="text-duka-teal text-xs font-bold">View All</button>
        </div>

        <div className="space-y-3">
          {transactions.map((transaction) => (
            <div key={transaction.id} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
              <div className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center",
                transaction.type === 'sale' ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
              )}>
                {transaction.type === 'sale' ? <ArrowUpRight className="w-6 h-6" /> : <ArrowDownRight className="w-6 h-6" />}
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-duka-ink truncate">{transaction.productName}</h3>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  {transaction.quantity} units • {transaction.createdAt?.toDate ? format(transaction.createdAt.toDate(), 'HH:mm') : 'Just now'}
                </p>
              </div>

              <div className="text-right">
                <p className={cn(
                  "font-black",
                  transaction.type === 'sale' ? "text-emerald-600" : "text-amber-600"
                )}>
                  {transaction.type === 'sale' ? '+' : '-'}{UGANDA_CURRENCY} {transaction.totalValue.toLocaleString()}
                </p>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  {transaction.type === 'sale' ? 'Sale' : 'Restock'}
                </p>
              </div>
            </div>
          ))}

          {transactions.length === 0 && !loading && (
            <div className="py-20 text-center bg-white rounded-2xl border-2 border-dashed border-gray-200">
              <History className="w-16 h-16 mx-auto mb-4 text-gray-200" />
              <h3 className="text-xl font-bold text-gray-900">No transactions yet</h3>
              <p className="text-gray-500">Sales and restocks will appear here.</p>
            </div>
          )}
        </div>
      </div>

      {/* New Sale Modal */}
      {showNewSale && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-lg rounded-t-[2.5rem] sm:rounded-[2.5rem] max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-duka-ink">New Sale</h2>
              <button onClick={() => setShowNewSale(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-6 h-6 text-gray-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Search & Scan */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Search products..."
                    className="w-full pl-12 pr-4 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                  />
                </div>
                <button 
                  onClick={() => setShowScanner(!showScanner)}
                  className="p-4 bg-gray-50 rounded-2xl text-duka-teal hover:bg-duka-teal hover:text-white transition-all"
                >
                  <Camera className="w-6 h-6" />
                </button>
              </div>

              {showScanner && (
                <div className="rounded-2xl overflow-hidden border border-gray-100">
                  <BarcodeScanner 
                    onScan={(code) => {
                      const p = products.find(prod => prod.barcode === code);
                      if (p) {
                        addToCart(p);
                        toast.success(`Added ${p.name}`);
                        setShowScanner(false);
                      } else {
                        toast.error('Product not found');
                      }
                    }} 
                    onClose={() => setShowScanner(false)} 
                  />
                </div>
              )}

              {/* Product Grid (Simplified) */}
              <div className="grid grid-cols-2 gap-3">
                {filteredProducts.slice(0, 6).map(product => (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    className="p-4 bg-gray-50 rounded-2xl text-left hover:bg-white hover:ring-2 hover:ring-duka-teal transition-all group"
                  >
                    <p className="font-bold text-duka-ink line-clamp-1">{product.name}</p>
                    <p className="text-xs font-black text-duka-teal">{UGANDA_CURRENCY} {product.sellingPrice.toLocaleString()}</p>
                  </button>
                ))}
              </div>

              {/* Cart Items */}
              <div className="space-y-4">
                <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">Cart Items</h3>
                {cart.map(item => (
                  <div key={item.product.id} className="flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-duka-ink truncate">{item.product.name}</p>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {UGANDA_CURRENCY} {item.product.sellingPrice.toLocaleString()} / unit
                      </p>
                    </div>
                    <div className="flex items-center gap-3 bg-gray-50 p-1 rounded-xl">
                      <button onClick={() => updateQuantity(item.product.id, -1)} className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-sm">
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-4 text-center font-bold text-sm">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.product.id, 1)} className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-sm">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {cart.length === 0 && (
                  <div className="py-8 text-center text-gray-400">
                    <ShoppingCart className="w-12 h-12 mx-auto mb-2 opacity-20" />
                    <p className="text-xs font-bold">Your cart is empty</p>
                  </div>
                )}
              </div>
            </div>

            {/* Checkout Footer */}
            <div className="p-6 bg-gray-50 border-t border-gray-100 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Total Amount</span>
                <span className="text-2xl font-black text-duka-teal">{UGANDA_CURRENCY} {cartTotal.toLocaleString()}</span>
              </div>
              <button
                disabled={cart.length === 0 || isCheckingOut}
                onClick={handleCheckout}
                className="w-full bg-duka-teal text-white font-black py-5 rounded-2xl shadow-xl shadow-teal-100 flex items-center justify-center gap-3 hover:bg-duka-ink transition-all disabled:opacity-50"
              >
                {isCheckingOut ? <Loader2 className="w-6 h-6 animate-spin" /> : <CheckCircle2 className="w-6 h-6" />}
                <span className="text-lg uppercase tracking-widest">Confirm Sale</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
