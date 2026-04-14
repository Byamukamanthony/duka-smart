import React from 'react';
import { 
  CheckCircle2, 
  Printer, 
  Share2, 
  ChevronRight,
  ShoppingCart,
  ArrowLeft,
  History as HistoryIcon,
  CreditCard,
  User,
  Mail,
  Plus
} from 'lucide-react';
import { motion } from 'motion/react';
import { GlassCard } from '../components/ui/GlassCard';
import { PillButton } from '../components/ui/PillButton';
import { useNavigate } from 'react-router-dom';

export default function History() {
  const navigate = useNavigate();

  return (
    <div className="space-y-8 pb-12">
      {/* Success Header */}
      <div className="flex flex-col items-center text-center space-y-4 py-8">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-20 h-20 bg-duka-emerald/20 rounded-3xl flex items-center justify-center"
        >
          <CheckCircle2 className="w-10 h-10 text-duka-emerald" />
        </motion.div>
        <div className="space-y-1">
          <h1 className="text-4xl font-black text-duka-ink tracking-tighter uppercase">Sale Confirmed</h1>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">Transaction ID: #DUKA-8829-XL</p>
        </div>
      </div>

      {/* Detailed Receipt Card */}
      <GlassCard className="p-0 overflow-hidden border-l-4 border-l-duka-orange">
        <div className="p-8 space-y-8">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-[10px] font-black text-duka-orange uppercase tracking-[0.2em]">Date of Sale</p>
              <h2 className="text-xl font-black text-duka-ink tracking-tight">October 24, 2023</h2>
              <p className="text-xs font-bold text-gray-400">02:45 PM • Register 01</p>
            </div>
            <div className="w-12 h-12 glass rounded-2xl flex items-center justify-center text-gray-300">
              <ShoppingCart className="w-6 h-6" />
            </div>
          </div>

          <div className="space-y-6">
            {[
              { name: 'Organic Arabica Beans (500g)', price: 44.00, qty: 2, sku: 'COF-001' },
              { name: 'Hand-Pressed Olive Oil (1L)', price: 32.50, qty: 1, sku: 'OIL-V7' },
              { name: 'Ceramic Storage Jar (L)', price: 19.00, qty: 3, sku: 'CER-89' },
            ].map((item, i) => (
              <div key={i} className="flex justify-between items-start group">
                <div className="space-y-1">
                  <h3 className="font-bold text-duka-ink group-hover:text-duka-teal transition-colors">{item.name}</h3>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">SKU: {item.sku} • Qty: {item.qty}</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-duka-ink">${(item.price * item.qty).toFixed(2)}</p>
                  <p className="text-[8px] font-bold text-gray-300">${item.price.toFixed(2)} / unit</p>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-dashed border-gray-200 pt-8 space-y-4">
            <div className="flex justify-between text-sm font-medium text-gray-400">
              <span>Subtotal</span>
              <span>$133.50</span>
            </div>
            <div className="flex justify-between text-sm font-medium text-gray-400">
              <span>VAT (15%)</span>
              <span>$20.03</span>
            </div>
            <div className="flex justify-between items-end pt-4">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-duka-ink uppercase tracking-[0.2em]">Total Amount</p>
                <p className="text-5xl font-black text-duka-ink tracking-tighter">$153.53</p>
              </div>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Payment Method */}
      <GlassCard className="p-6 flex items-center gap-4">
        <div className="w-12 h-12 bg-duka-ink text-white rounded-2xl flex items-center justify-center">
          <CreditCard className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Payment Method</p>
          <h3 className="font-bold text-duka-ink">Card ending in •••• 4242</h3>
          <p className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">Authorization: #AUTH-0092</p>
        </div>
      </GlassCard>

      {/* Customer Info */}
      <GlassCard className="p-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 glass rounded-2xl flex items-center justify-center text-duka-ink/40">
            <User className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Customer</p>
            <h3 className="font-bold text-duka-ink">Anonymous Guest</h3>
          </div>
        </div>
        <button className="text-[10px] font-black text-duka-teal uppercase tracking-widest">Add Info</button>
      </GlassCard>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-4">
        <PillButton variant="primary" className="glass-dark border-none py-6" icon={<Printer className="w-5 h-5" />}>
          Print Receipt
        </PillButton>
        <PillButton variant="secondary" className="py-6" icon={<Share2 className="w-5 h-5" />}>
          Email Link
        </PillButton>
      </div>

      <PillButton 
        onClick={() => navigate('/scan')}
        className="w-full py-6 bg-duka-orange text-duka-ink border-none shadow-duka-orange/20" 
        icon={<Plus className="w-6 h-6" />}
      >
        New Sale
      </PillButton>

      <div className="text-center py-8">
        <p className="text-xs italic text-gray-400">"Thank you for supporting artisan suppliers."</p>
        <div className="flex justify-center gap-1 mt-4">
          <div className="w-1 h-1 bg-gray-200 rounded-full" />
          <div className="w-1 h-1 bg-gray-200 rounded-full" />
          <div className="w-1 h-1 bg-gray-200 rounded-full" />
        </div>
      </div>
    </div>
  );
}
