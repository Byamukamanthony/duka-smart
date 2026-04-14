/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  AlertTriangle, 
  MessageCircle, 
  Printer, 
  Package, 
  Plus, 
  Minus, 
  Trash2,
  Share2,
  Users,
  ChevronRight
} from 'lucide-react';
import { 
  db, 
  auth,
  collection, 
  onSnapshot, 
  handleFirestoreError, 
  OperationType 
} from '../firebase';
import { Product, Supplier } from '../types';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

export default function Reorder() {
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [reorderList, setReorderList] = useState<{ product: Product; quantity: number }[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<string>('');

  useEffect(() => {
    const shopId = auth.currentUser?.uid;
    if (!shopId) return;
    
    const productsRef = collection(db, 'shops', shopId, 'products');
    const suppliersRef = collection(db, 'shops', shopId, 'suppliers');

    const unsubscribeProducts = onSnapshot(productsRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      const low = data.filter(p => p.currentStock <= p.lowStockThreshold);
      setLowStockProducts(low);
      
      // Initialize reorder list with suggested quantities
      setReorderList(low.map(p => ({ 
        product: p, 
        quantity: Math.max(10, p.lowStockThreshold * 2 - p.currentStock) 
      })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, `shops/${shopId}/products`));

    const unsubscribeSuppliers = onSnapshot(suppliersRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supplier));
      setSuppliers(data);
      if (data.length > 0) setSelectedSupplier(data[0].id);
    }, (error) => handleFirestoreError(error, OperationType.LIST, `shops/${shopId}/suppliers`));

    return () => {
      unsubscribeProducts();
      unsubscribeSuppliers();
    };
  }, []);

  const updateQuantity = (productId: string, delta: number) => {
    setReorderList(prev => prev.map(item => 
      item.product.id === productId 
        ? { ...item, quantity: Math.max(1, item.quantity + delta) } 
        : item
    ));
  };

  const removeFromList = (productId: string) => {
    setReorderList(prev => prev.filter(item => item.product.id !== productId));
  };

  const handleWhatsAppExport = () => {
    if (reorderList.length === 0) {
      toast.error('Reorder list is empty!');
      return;
    }

    const supplier = suppliers.find(s => s.id === selectedSupplier);
    const shopName = "My Duka"; 
    
    let message = `*REORDER LIST - ${shopName}*\n\n`;
    reorderList.forEach(item => {
      message += `• ${item.product.name}: ${item.quantity} ${item.product.unit}\n`;
    });
    message += `\n_Generated via Duka Smart_`;

    const encodedMessage = encodeURIComponent(message);
    const phone = supplier?.phone.replace(/\D/g, '') || '';
    const url = `https://wa.me/${phone}?text=${encodedMessage}`;
    
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="bg-[#FDF2EB] p-8 rounded-[2.5rem] border border-[#F6D5C1] relative overflow-hidden">
        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#B45309] opacity-70">Inventory Health</p>
            <div className="px-3 py-1 bg-white/50 rounded-full text-[10px] font-bold text-[#B45309]">Alert</div>
          </div>
          
          <div className="space-y-1">
            <p className="text-5xl font-black tracking-tighter text-[#B45309]">
              {lowStockProducts.length.toString().padStart(2, '0')} Items
            </p>
            <p className="text-xs font-bold text-[#B45309]/70">Currently below stock threshold</p>
          </div>
        </div>

        {/* Decorative Circles */}
        <div className="absolute -right-10 -top-10 w-40 h-40 bg-duka-orange/5 rounded-full blur-2xl" />
      </div>

      {/* Supplier Selection */}
      <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm space-y-4">
        <div className="flex items-center gap-3 px-2">
          <Users className="w-5 h-5 text-duka-teal" />
          <h2 className="text-sm font-black text-duka-ink uppercase tracking-widest">Select Supplier</h2>
        </div>
        <select
          className="w-full px-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold appearance-none"
          value={selectedSupplier}
          onChange={e => setSelectedSupplier(e.target.value)}
        >
          {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} ({s.category})</option>)}
          {suppliers.length === 0 && <option value="">No suppliers added</option>}
        </select>
      </div>

      {/* Reorder List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-lg font-extrabold text-duka-ink">Reorder List</h2>
          <button onClick={handleWhatsAppExport} className="text-duka-teal text-xs font-bold flex items-center gap-1">
            <Share2 className="w-4 h-4" />
            Share
          </button>
        </div>

        <div className="space-y-3">
          {reorderList.map(item => (
            <div key={item.product.id} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
              <div className="w-14 h-14 bg-gray-50 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0">
                {item.product.imageUrl ? (
                  <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <Package className="text-gray-200 w-6 h-6" />
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-duka-ink truncate">{item.product.name}</h3>
                <p className="text-[10px] font-bold text-red-500 uppercase tracking-wider">
                  Stock: {item.product.currentStock} {item.product.unit}
                </p>
              </div>

              <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-xl">
                <button 
                  onClick={() => updateQuantity(item.product.id, -1)}
                  className="w-8 h-8 bg-white text-gray-900 border border-gray-200 rounded-lg flex items-center justify-center hover:bg-red-50 hover:text-red-600 transition-all shadow-sm"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="w-10 text-center">
                  <span className="font-bold text-sm">{item.quantity}</span>
                </div>
                <button 
                  onClick={() => updateQuantity(item.product.id, 1)}
                  className="w-8 h-8 bg-white text-gray-900 border border-gray-200 rounded-lg flex items-center justify-center hover:bg-teal-50 hover:text-duka-teal transition-all shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          {reorderList.length === 0 && (
            <div className="py-20 text-center bg-white rounded-[2.5rem] border-2 border-dashed border-gray-100">
              <Package className="w-16 h-16 mx-auto mb-4 text-gray-200" />
              <h3 className="text-xl font-bold text-gray-900">All stock levels good</h3>
              <p className="text-gray-500">No items need reordering right now.</p>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={handleWhatsAppExport}
          disabled={reorderList.length === 0}
          className="bg-[#25D366] text-white font-black py-5 rounded-2xl shadow-xl shadow-green-100 flex items-center justify-center gap-3 hover:bg-[#128C7E] transition-all disabled:opacity-50"
        >
          <MessageCircle className="w-6 h-6" />
          <span className="text-sm uppercase tracking-widest">WhatsApp</span>
        </button>
        
        <button
          onClick={() => window.print()}
          disabled={reorderList.length === 0}
          className="bg-duka-ink text-white font-black py-5 rounded-2xl shadow-xl shadow-gray-100 flex items-center justify-center gap-3 hover:bg-black transition-all disabled:opacity-50"
        >
          <Printer className="w-6 h-6" />
          <span className="text-sm uppercase tracking-widest">Print</span>
        </button>
      </div>
    </div>
  );
}
