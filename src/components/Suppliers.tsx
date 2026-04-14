/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  Phone, 
  MessageCircle, 
  Trash2, 
  X,
  Save,
  Loader2,
  Tag,
  Filter,
  MoreHorizontal
} from 'lucide-react';
import { 
  db, 
  auth,
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  handleFirestoreError, 
  OperationType 
} from '../firebase';
import { Supplier } from '../types';
import { CATEGORIES } from '../constants';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    category: CATEGORIES[0],
    notes: ''
  });

  useEffect(() => {
    const shopId = auth.currentUser?.uid;
    if (!shopId) return;
    
    const suppliersRef = collection(db, 'shops', shopId, 'suppliers');
    const q = query(suppliersRef, orderBy('name', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supplier));
      setSuppliers(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, `shops/${shopId}/suppliers`));

    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const shopId = auth.currentUser?.uid;
    if (!shopId) return;

    try {
      await addDoc(collection(db, 'shops', shopId, 'suppliers'), formData);
      toast.success('Supplier added successfully!');
      setShowAddModal(false);
      setFormData({ name: '', phone: '', category: CATEGORIES[0], notes: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `shops/${shopId}/suppliers`);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this supplier?')) return;
    
    const shopId = auth.currentUser?.uid;
    if (!shopId) return;

    try {
      await deleteDoc(doc(db, 'shops', shopId, 'suppliers', id));
      toast.success('Supplier deleted');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `shops/${shopId}/suppliers/${id}`);
    }
  };

  const filteredSuppliers = suppliers.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="relative flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search suppliers..."
            className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white border border-gray-100 shadow-sm outline-none focus:border-duka-teal transition-all"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <button className="p-4 bg-white rounded-2xl border border-gray-100 shadow-sm text-duka-teal">
          <Filter className="w-6 h-6" />
        </button>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between px-2">
        <h2 className="text-lg font-extrabold text-duka-ink">Supplier Contacts</h2>
        <button onClick={() => setShowAddModal(true)} className="p-1 bg-duka-teal rounded-lg text-white">
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Supplier List */}
      <div className="space-y-4">
        {filteredSuppliers.map(supplier => (
          <div key={supplier.id} className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm space-y-6">
            <div className="flex items-start justify-between">
              <div className="flex gap-4 items-center">
                <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
                  <Users className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-duka-ink">{supplier.name}</h3>
                  <p className="text-[10px] font-extrabold text-duka-teal uppercase tracking-[0.2em]">{supplier.category}</p>
                </div>
              </div>
              <button onClick={() => handleDelete(supplier.id)} className="p-2 text-gray-300 hover:text-red-500 transition-colors">
                <Trash2 className="w-5 h-5" />
              </button>
            </div>

            {supplier.notes && (
              <p className="text-sm text-gray-500 italic bg-gray-50 p-4 rounded-2xl border border-gray-100">
                "{supplier.notes}"
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <a
                href={`tel:${supplier.phone}`}
                className="flex items-center justify-center gap-2 bg-duka-teal text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-teal-100 hover:bg-duka-ink transition-all"
              >
                <Phone className="w-4 h-4" />
                Call
              </a>
              <a
                href={`https://wa.me/${supplier.phone.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-emerald-50 text-emerald-600 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-100 transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
            </div>
          </div>
        ))}

        {filteredSuppliers.length === 0 && (
          <div className="py-20 text-center bg-white rounded-[2.5rem] border-2 border-dashed border-gray-100">
            <Users className="w-16 h-16 mx-auto mb-4 text-gray-200" />
            <h3 className="text-xl font-bold text-gray-900">No suppliers found</h3>
            <p className="text-gray-500">Add your first supplier to start reordering.</p>
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-md rounded-t-[2.5rem] sm:rounded-[2.5rem] overflow-hidden flex flex-col shadow-2xl">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-duka-ink">Add Supplier</h2>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-6 h-6 text-gray-400" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-[0.2em] ml-2">Supplier Name</label>
                <input
                  required
                  type="text"
                  className="w-full px-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold"
                  value={formData.name}
                  onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-[0.2em] ml-2">Phone Number</label>
                <input
                  required
                  type="tel"
                  placeholder="e.g. +256 700 000000"
                  className="w-full px-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold"
                  value={formData.phone}
                  onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-[0.2em] ml-2">Category</label>
                <select
                  className="w-full px-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold appearance-none"
                  value={formData.category}
                  onChange={e => setFormData(prev => ({ ...prev, category: e.target.value }))}
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-[0.2em] ml-2">Notes (Optional)</label>
                <textarea
                  className="w-full px-6 py-4 rounded-2xl bg-gray-50 border-none outline-none focus:ring-2 focus:ring-duka-teal transition-all font-bold resize-none"
                  rows={3}
                  value={formData.notes}
                  onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>

              <button
                disabled={loading}
                type="submit"
                className="w-full bg-duka-teal text-white font-black py-5 rounded-2xl shadow-xl shadow-teal-100 flex items-center justify-center gap-3 hover:bg-duka-ink transition-all disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
                <span className="text-lg uppercase tracking-widest">Save Supplier</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
