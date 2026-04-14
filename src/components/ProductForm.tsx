/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Package, 
  Tag, 
  Layers, 
  DollarSign, 
  AlertTriangle, 
  Barcode, 
  Camera,
  Save,
  Loader2
} from 'lucide-react';
import { 
  db, 
  auth,
  collection, 
  addDoc, 
  updateDoc,
  doc,
  serverTimestamp, 
  handleFirestoreError, 
  OperationType 
} from '../firebase';
import { CATEGORIES, UNITS, DEFAULT_LOW_THRESHOLD, DEFAULT_CRITICAL_THRESHOLD } from '../constants';
import { Product } from '../types';
import { toast } from 'sonner';
import BarcodeScanner from './BarcodeScanner';
import { GlassCard } from './ui/GlassCard';
import { PillButton } from './ui/PillButton';
import { motion } from 'motion/react';

interface Props {
  product?: Product; // If provided, we are in edit mode
  onClose: () => void;
  onSuccess: () => void;
}

export default function ProductForm({ product, onClose, onSuccess }: Props) {
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    category: CATEGORIES[0],
    unit: UNITS[0],
    buyingPrice: '',
    sellingPrice: '',
    currentStock: '',
    lowStockThreshold: DEFAULT_LOW_THRESHOLD.toString(),
    criticalThreshold: DEFAULT_CRITICAL_THRESHOLD.toString(),
    barcode: ''
  });

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name,
        category: product.category,
        unit: product.unit,
        buyingPrice: product.buyingPrice.toString(),
        sellingPrice: product.sellingPrice.toString(),
        currentStock: product.currentStock.toString(),
        lowStockThreshold: product.lowStockThreshold.toString(),
        criticalThreshold: product.criticalThreshold.toString(),
        barcode: product.barcode || ''
      });
    }
  }, [product]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const shopId = auth.currentUser?.uid;
    if (!shopId) return;

    try {
      const productData = {
        ...formData,
        buyingPrice: parseFloat(formData.buyingPrice) || 0,
        sellingPrice: parseFloat(formData.sellingPrice) || 0,
        currentStock: parseFloat(formData.currentStock) || 0,
        lowStockThreshold: parseFloat(formData.lowStockThreshold) || 0,
        criticalThreshold: parseFloat(formData.criticalThreshold) || 0,
        updatedAt: serverTimestamp()
      };

      if (product) {
        // Edit mode
        await updateDoc(doc(db, 'shops', shopId, 'products', product.id), productData);
        toast.success('Product updated successfully!');
      } else {
        // Add mode
        await addDoc(collection(db, 'shops', shopId, 'products'), productData);
        toast.success('Product added successfully!');
      }
      
      onSuccess();
      onClose();
    } catch (error) {
      const op = product ? OperationType.UPDATE : OperationType.CREATE;
      const path = product ? `shops/${shopId}/products/${product.id}` : `shops/${shopId}/products`;
      handleFirestoreError(error, op, path);
    } finally {
      setLoading(false);
    }
  };

  const handleScan = (code: string) => {
    setFormData(prev => ({ ...prev, barcode: code }));
    setShowScanner(false);
    toast.success(`Barcode scanned: ${code}`);
  };

  const isFormValid = 
    formData.name.trim() !== '' && 
    formData.buyingPrice !== '' && 
    formData.sellingPrice !== '' && 
    formData.currentStock !== '';

  return (
    <div className="fixed inset-0 z-50 bg-duka-ink/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl overflow-hidden relative animate-in slide-in-from-bottom duration-300">
        <header className="p-8 border-b border-gray-50 flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-black text-duka-ink tracking-tight">
              {product ? 'Edit Product' : 'Add Product'}
            </h2>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Product Details</p>
          </div>
          <button onClick={onClose} className="w-12 h-12 bg-gray-50 text-gray-400 rounded-2xl flex items-center justify-center hover:bg-gray-100 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-8 space-y-8 max-h-[80vh] overflow-y-auto">
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">Product Name</label>
                <div className="relative">
                  <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 w-5 h-5" />
                  <input
                    required
                    type="text"
                    placeholder="e.g. Sugar, Nido, Coca-Cola"
                    className="w-full pl-12 pr-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold"
                    value={formData.name}
                    onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">Category</label>
                  <div className="relative">
                    <Layers className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 w-5 h-5" />
                    <select
                      className="w-full pl-12 pr-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold appearance-none"
                      value={formData.category}
                      onChange={e => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    >
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">Unit</label>
                  <select
                    className="w-full px-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold appearance-none"
                    value={formData.unit}
                    onChange={e => setFormData(prev => ({ ...prev, unit: e.target.value }))}
                  >
                    {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* Pricing */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">Buying Price</label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 w-5 h-5" />
                  <input
                    required
                    type="number"
                    placeholder="UGX"
                    className="w-full pl-12 pr-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold"
                    value={formData.buyingPrice}
                    onChange={e => setFormData(prev => ({ ...prev, buyingPrice: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">Selling Price</label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 w-5 h-5" />
                  <input
                    required
                    type="number"
                    placeholder="UGX"
                    className="w-full pl-12 pr-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold"
                    value={formData.sellingPrice}
                    onChange={e => setFormData(prev => ({ ...prev, sellingPrice: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            {/* Stock Levels */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">Initial Stock</label>
                <input
                  required
                  type="number"
                  placeholder="Quantity"
                  className="w-full px-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold"
                  value={formData.currentStock}
                  onChange={e => setFormData(prev => ({ ...prev, currentStock: e.target.value }))}
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">Alert Level</label>
                <div className="relative">
                  <AlertTriangle className="absolute left-4 top-1/2 -translate-y-1/2 text-duka-orange w-5 h-5" />
                  <input
                    required
                    type="number"
                    className="w-full pl-12 pr-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold"
                    value={formData.lowStockThreshold}
                    onChange={e => setFormData(prev => ({ ...prev, lowStockThreshold: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            {/* Barcode */}
            <div>
              <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">Barcode (Optional)</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Barcode className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Scan or type barcode"
                    className="w-full pl-12 pr-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold"
                    value={formData.barcode}
                    onChange={e => setFormData(prev => ({ ...prev, barcode: e.target.value }))}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowScanner(true)}
                  className="w-14 h-14 bg-gray-50 text-duka-ink rounded-2xl flex items-center justify-center hover:bg-gray-100 transition-colors"
                >
                  <Camera className="w-6 h-6" />
                </button>
              </div>
            </div>
          </div>

          <button
            disabled={loading || !isFormValid}
            type="submit"
            className="w-full bg-duka-ink text-white font-black py-5 rounded-[2rem] shadow-xl shadow-gray-200 flex items-center justify-center gap-3 hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
            <span className="text-lg uppercase tracking-widest">{product ? 'Update' : 'Save'} Product</span>
          </button>
        </form>

        {showScanner && (
          <BarcodeScanner 
            onScan={handleScan} 
            onClose={() => setShowScanner(false)} 
          />
        )}
      </div>
    </div>
  );
}
