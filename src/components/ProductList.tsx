/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  Package, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  ChevronRight,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
  Minus
} from 'lucide-react';
import { 
  db, 
  auth,
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  deleteDoc, 
  doc, 
  updateDoc, 
  increment, 
  serverTimestamp,
  addDoc,
  handleFirestoreError,
  OperationType
} from '../firebase';
import { Product } from '../types';
import { UGANDA_CURRENCY, CATEGORIES } from '../constants';
import ProductForm from './ProductForm';
import { toast } from 'sonner';

export default function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const shopId = auth.currentUser?.uid;
    if (!shopId) return;
    
    const productsRef = collection(db, 'shops', shopId, 'products');
    const q = query(productsRef, orderBy('name', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(data);
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, `shops/${shopId}/products`));

    return () => unsubscribe();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    
    const shopId = auth.currentUser?.uid;
    if (!shopId) return;

    try {
      await deleteDoc(doc(db, 'shops', shopId, 'products', id));
      toast.success('Product deleted');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `shops/${shopId}/products/${id}`);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setShowFormModal(true);
  };

  const handleAdd = () => {
    setEditingProduct(undefined);
    setShowFormModal(true);
  };

  const handleStockAdjust = async (product: Product, amount: number) => {
    const shopId = auth.currentUser?.uid;
    if (!shopId) return;

    if (amount < 0 && product.currentStock + amount < 0) {
      toast.error('Not enough stock!');
      return;
    }

    try {
      const type = amount > 0 ? 'restock' : 'sale';
      const absAmount = Math.abs(amount);

      await updateDoc(doc(db, 'shops', shopId, 'products', product.id), {
        currentStock: increment(amount),
        updatedAt: serverTimestamp()
      });

      await addDoc(collection(db, 'shops', shopId, 'transactions'), {
        type,
        productId: product.id,
        productName: product.name,
        quantity: absAmount,
        unitPrice: type === 'sale' ? product.sellingPrice : product.buyingPrice,
        totalValue: absAmount * (type === 'sale' ? product.sellingPrice : product.buyingPrice),
        createdAt: serverTimestamp()
      });

      toast.success(`${type === 'sale' ? 'Sold' : 'Restocked'} ${absAmount} ${product.unit}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}/products/${product.id}`);
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.barcode?.includes(searchTerm);
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const lowStockCount = products.filter(p => p.currentStock <= p.lowStockThreshold && p.currentStock > 0).length;
  const outOfStockCount = products.filter(p => p.currentStock <= 0).length;

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="relative flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search inventory..."
            className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white border border-gray-100 shadow-sm outline-none focus:border-duka-teal transition-all"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <button className="p-4 bg-white rounded-2xl border border-gray-100 shadow-sm text-duka-teal">
          <Filter className="w-6 h-6" />
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4">
        <div className="bg-duka-teal p-6 rounded-[2rem] text-white space-y-4">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] opacity-70">Total Items</p>
          <div className="flex items-center justify-between">
            <p className="text-5xl font-black tracking-tighter">{products.length.toLocaleString()}</p>
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#FDF2EB] p-6 rounded-[2rem] border border-[#F6D5C1] space-y-2">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#B45309] opacity-70">Low Stock</p>
            <p className="text-3xl font-black text-[#B45309]">{lowStockCount.toString().padStart(2, '0')} Items</p>
          </div>
          <div className="bg-[#EBF5F3] p-6 rounded-[2rem] border border-[#D1E7E2] space-y-2">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-duka-teal opacity-70">Out of Stock</p>
            <p className="text-3xl font-black text-duka-teal">{outOfStockCount.toString().padStart(2, '0')} Items</p>
          </div>
        </div>
      </div>

      {/* Product List Header */}
      <div className="flex items-center justify-between px-2">
        <h2 className="text-lg font-extrabold text-duka-ink">Product Catalogue</h2>
        <button onClick={handleAdd} className="p-1 bg-duka-teal rounded-lg text-white">
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Product List */}
      <div className="space-y-4">
        {filteredProducts.map(product => (
          <div key={product.id} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex gap-4 items-center group">
            <div className="w-20 h-20 bg-gray-50 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0">
              {product.imageUrl ? (
                <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <Package className="text-gray-200 w-8 h-8" />
              )}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-duka-ink truncate">{product.name}</h3>
                {product.currentStock <= product.criticalThreshold ? (
                  <span className="px-2 py-0.5 bg-red-100 text-red-700 text-[8px] font-black uppercase rounded-full">Low</span>
                ) : (
                  <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[8px] font-black uppercase rounded-full">Good</span>
                )}
              </div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                SKU: {product.barcode || 'N/A'} • {product.unit}
              </p>
              <p className="text-sm font-black text-duka-teal mt-1">
                {UGANDA_CURRENCY} {product.sellingPrice.toLocaleString()}
              </p>
            </div>

            <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-xl">
              <button 
                onClick={() => handleStockAdjust(product, -1)}
                className="w-8 h-8 bg-white text-gray-900 border border-gray-200 rounded-lg flex items-center justify-center hover:bg-red-50 hover:text-red-600 transition-all shadow-sm"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-6 text-center font-bold text-sm">{product.currentStock}</span>
              <button 
                onClick={() => handleStockAdjust(product, 1)}
                className="w-8 h-8 bg-white text-gray-900 border border-gray-200 rounded-lg flex items-center justify-center hover:bg-teal-50 hover:text-duka-teal transition-all shadow-sm"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {filteredProducts.length === 0 && !loading && (
          <div className="py-20 text-center bg-white rounded-2xl border-2 border-dashed border-gray-200">
            <Package className="w-16 h-16 mx-auto mb-4 text-gray-200" />
            <h3 className="text-xl font-bold text-gray-900">No products found</h3>
            <p className="text-gray-500">Try searching for something else.</p>
          </div>
        )}
      </div>

      {showFormModal && (
        <ProductForm 
          product={editingProduct}
          onClose={() => setShowFormModal(false)} 
          onSuccess={() => {}} 
        />
      )}
    </div>
  );
}


function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
