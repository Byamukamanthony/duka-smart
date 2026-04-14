/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  TrendingUp, 
  AlertTriangle, 
  Package, 
  ArrowUpRight, 
  Plus,
  ShoppingCart,
  ScanLine,
  ChevronRight,
  Activity
} from 'lucide-react';
import { 
  db, 
  auth,
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  Timestamp,
  handleFirestoreError,
  OperationType
} from '../firebase';
import { Product, Transaction } from '../types';
import { UGANDA_CURRENCY } from '../constants';
import { Link } from 'react-router-dom';
import { GlassCard } from './ui/GlassCard';
import { PillButton } from './ui/PillButton';
import { motion } from 'motion/react';

export default function Dashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [todaySales, setTodaySales] = useState(0);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);

  useEffect(() => {
    const shopId = auth.currentUser?.uid;
    if (!shopId) return;
    
    const productsRef = collection(db, 'shops', shopId, 'products');
    const transactionsRef = collection(db, 'shops', shopId, 'transactions');

    const unsubscribeProducts = onSnapshot(productsRef, (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(productsData);
      setLowStockProducts(productsData.filter(p => p.currentStock <= p.lowStockThreshold));
    }, (error) => handleFirestoreError(error, OperationType.LIST, `shops/${shopId}/products`));

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    
    const todayQuery = query(
      transactionsRef,
      where('createdAt', '>=', Timestamp.fromDate(startOfToday)),
      where('type', '==', 'sale'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeTransactions = onSnapshot(todayQuery, (snapshot) => {
      const txs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
      setRecentTransactions(txs);
      setTodaySales(txs.reduce((sum, tx) => sum + tx.totalValue, 0));
    }, (error) => handleFirestoreError(error, OperationType.LIST, `shops/${shopId}/transactions`));

    return () => {
      unsubscribeProducts();
      unsubscribeTransactions();
    };
  }, []);

  return (
    <div className="space-y-8 pb-12">
      {/* Hero: Daily Revenue */}
      <section className="space-y-2">
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">Daily Revenue</p>
        <div className="flex items-end justify-between">
          <div className="space-y-1">
            <h1 className="text-xl font-black text-duka-teal opacity-60 tracking-tight">KES</h1>
            <motion.p 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-6xl font-black text-duka-ink tracking-tighter leading-none"
            >
              {todaySales.toLocaleString()}
            </motion.p>
          </div>
          <div className="flex items-center gap-1 text-duka-emerald font-black text-sm mb-2">
            <ArrowUpRight className="w-4 h-4" />
            <span>+12.4%</span>
          </div>
        </div>
      </section>

      {/* Efficiency Score */}
      <GlassCard className="glass-dark text-white border-none p-8 space-y-6">
        <div className="space-y-2">
          <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">Efficiency Score</p>
          <p className="text-5xl font-black tracking-tighter">94%</p>
        </div>
        <p className="text-sm font-medium text-white/60 leading-relaxed">
          System performing at peak capacity. All logistics synchronized.
        </p>
      </GlassCard>

      {/* Action CTA */}
      <Link to="/scan">
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="bg-duka-orange p-6 rounded-[2rem] flex items-center gap-6 shadow-2xl shadow-duka-orange/20 relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl group-hover:bg-white/20 transition-all" />
          <div className="w-16 h-16 glass rounded-2xl flex items-center justify-center text-duka-ink">
            <ScanLine className="w-8 h-8" />
          </div>
          <div className="flex-1 space-y-1">
            <h2 className="text-xl font-black text-duka-ink tracking-tight uppercase">Start Scanning</h2>
            <p className="text-xs font-bold text-duka-ink/60">Process new items or customer checkout</p>
          </div>
          <ChevronRight className="w-6 h-6 text-duka-ink/40" />
        </motion.div>
      </Link>

      {/* Low Stock Alerts */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-sm font-black text-duka-ink uppercase tracking-widest">Low Stock Alerts</h2>
          <span className="px-2 py-1 glass rounded-lg text-[10px] font-black text-red-500">{lowStockProducts.length} ITEMS</span>
        </div>
        
        <div className="space-y-3">
          {lowStockProducts.slice(0, 2).map(product => (
            <GlassCard key={product.id} className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center">
                  <Package className="w-5 h-5 text-gray-300" />
                </div>
                <p className="font-bold text-duka-ink">{product.name}</p>
              </div>
              <p className="text-xs font-black text-red-500 uppercase tracking-widest">{product.currentStock} left</p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Inventory Health */}
      <GlassCard className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Inventory Health</h2>
          <Activity className="w-4 h-4 text-duka-teal" />
        </div>
        <div className="space-y-2">
          <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              whileInView={{ width: '88%' }}
              className="h-full bg-duka-teal" 
            />
          </div>
          <div className="flex justify-between text-[10px] font-black text-duka-ink/60 uppercase tracking-widest">
            <span>88% Optimal Coverage</span>
          </div>
        </div>
        <p className="text-xs font-medium text-gray-400">Predicted restock date: <span className="text-duka-ink font-bold">Oct 24</span></p>
      </GlassCard>

      {/* Weekly Trend */}
      <GlassCard className="glass-dark p-6 space-y-6">
        <h2 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">Weekly Trend</h2>
        <div className="flex items-end justify-between h-24 gap-2">
          {[40, 60, 45, 75, 85, 65, 95].map((h, i) => (
            <motion.div 
              key={i}
              initial={{ height: 0 }}
              whileInView={{ height: `${h}%` }}
              className={cn(
                "flex-1 rounded-t-lg transition-all",
                i === 6 ? "bg-duka-orange" : "bg-duka-emerald/40"
              )}
            />
          ))}
        </div>
        <div className="flex justify-between text-[8px] font-black text-white/20 uppercase tracking-widest">
          <span>Monday — Sunday</span>
        </div>
      </GlassCard>

      {/* Recent Ledger */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-2xl font-black text-duka-ink tracking-tight">Recent Ledger</h2>
          <Link to="/history" className="text-[10px] font-black text-duka-teal uppercase tracking-widest border-b-2 border-duka-teal/20 pb-1">View Archive</Link>
        </div>
        
        <div className="space-y-4">
          {recentTransactions.slice(0, 3).map(tx => (
            <div key={tx.id} className="flex items-center gap-4 group">
              <div className="w-14 h-14 glass rounded-2xl flex items-center justify-center group-hover:bg-duka-teal/5 transition-all">
                <ShoppingCart className="w-6 h-6 text-duka-ink/40" />
              </div>
              <div className="flex-1 space-y-0.5">
                <h3 className="font-bold text-duka-ink">Order #{tx.id.slice(-4)}</h3>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  {new Date(tx.createdAt.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {tx.items.length} items
                </p>
              </div>
              <div className="text-right space-y-0.5">
                <p className="font-black text-duka-ink">KES {tx.totalValue.toLocaleString()}</p>
                <p className="text-[8px] font-black text-duka-teal uppercase tracking-widest">Completed</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
