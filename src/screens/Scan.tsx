import React, { useState, useEffect, useRef } from 'react';
import { 
  ScanLine, 
  X, 
  Plus, 
  Minus, 
  CheckCircle2,
  Package,
  ShoppingCart,
  Trash2,
  Printer,
  Loader2,
  Camera
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PillButton } from '../components/ui/PillButton';
import { useNavigate } from 'react-router-dom';
import { 
  db, 
  auth, 
  collection, 
  query, 
  where, 
  getDocs, 
  writeBatch, 
  doc, 
  increment, 
  serverTimestamp,
  handleFirestoreError,
  OperationType
} from '../firebase';
import { Product } from '../types';
import { UGANDA_CURRENCY } from '../constants';
import { toast } from 'sonner';
import BarcodeScanner from '../components/BarcodeScanner';
import { Receipt } from '../components/Receipt';

export default function Scan() {
  const navigate = useNavigate();
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [showScanner, setShowScanner] = useState(true);
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);
  const [isProcessingScan, setIsProcessingScan] = useState(false);
  const [transactionId, setTransactionId] = useState<string | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);

  const cartTotal = cart.reduce((sum, item) => sum + (item.product.sellingPrice * item.quantity), 0);

  // Sound feedback for scanning
  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.1, audioCtx.currentTime + 0.01);
      gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.1);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.1);
    } catch (e) {
      console.warn('Audio feedback failed', e);
    }
  };

  const handleScan = async (code: string) => {
    if (isProcessingScan || code === lastScannedCode) return;
    
    setIsProcessingScan(true);
    setLastScannedCode(code);
    
    // Reset last scanned code after 1 second to allow faster re-scanning
    setTimeout(() => setLastScannedCode(null), 1000);

    const shopId = auth.currentUser?.uid;
    if (!shopId) return;

    try {
      const productsRef = collection(db, 'shops', shopId, 'products');
      const q = query(productsRef, where('barcode', '==', code));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        toast.error(`Product not found: ${code}`);
      } else {
        const productData = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Product;
        
        if (productData.currentStock <= 0) {
          toast.error(`${productData.name} is out of stock!`);
        } else {
          playBeep();
          setCart(prev => {
            const existing = prev.find(item => item.product.id === productData.id);
            if (existing) {
              if (existing.quantity >= productData.currentStock) {
                toast.error('Not enough stock!');
                return prev;
              }
              return prev.map(item => item.product.id === productData.id ? { ...item, quantity: item.quantity + 1 } : item);
            }
            return [...prev, { product: productData, quantity: 1 }];
          });
          toast.success(`Added ${productData.name}`, { duration: 1000 });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `shops/${shopId}/products`);
    } finally {
      setIsProcessingScan(false);
    }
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

  const clearCart = () => {
    if (cart.length === 0) return;
    setCart([]);
    toast.info('Cart cleared');
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsCheckingOut(true);
    const shopId = auth.currentUser?.uid;
    if (!shopId) return;

    const batch = writeBatch(db);
    const newTxId = `TX-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    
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
          createdAt: serverTimestamp(),
          transactionId: newTxId
        });

        const productRef = doc(db, 'shops', shopId, 'products', item.product.id);
        batch.update(productRef, {
          currentStock: increment(-item.quantity),
          updatedAt: serverTimestamp()
        });
      }

      await batch.commit();
      setTransactionId(newTxId);
      setShowReceipt(true);
      toast.success('Sale completed successfully!');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `shops/${shopId}/transactions`);
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDone = () => {
    setCart([]);
    setShowReceipt(false);
    setTransactionId(null);
    setShowScanner(true);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-duka-ink flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-6 flex items-center justify-between bg-duka-ink/80 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-duka-teal rounded-xl flex items-center justify-center">
            <ScanLine className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black text-white tracking-tight">Smart Scan</h1>
            <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Continuous Mode Active</p>
          </div>
        </div>
        <button 
          onClick={() => navigate('/')}
          className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-white/60 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="flex-1 flex flex-col sm:flex-row overflow-hidden">
        {/* Scanner Section */}
        <div className="flex-1 relative bg-black overflow-hidden group">
          {showScanner ? (
            <BarcodeScanner 
              onScan={handleScan} 
              onClose={() => setShowScanner(false)} 
              continuous={true}
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
              <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center mb-6">
                <Camera className="w-10 h-10 text-white/20" />
              </div>
              <h2 className="text-xl font-black text-white mb-2">Scanner Paused</h2>
              <p className="text-white/40 text-sm mb-8">Tap to resume scanning items</p>
              <PillButton onClick={() => setShowScanner(true)} className="px-8">
                Resume Scanner
              </PillButton>
            </div>
          )}
          
          {/* Scan Animation Overlay */}
          <AnimatePresence>
            {isProcessingScan && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-duka-teal/20 pointer-events-none flex items-center justify-center"
              >
                <div className="w-32 h-32 border-4 border-duka-teal rounded-full animate-ping" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Cart Section */}
        <div className="w-full sm:w-[400px] bg-white flex flex-col shadow-2xl">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-duka-teal" />
              <h2 className="text-sm font-black text-duka-ink uppercase tracking-widest">Current Cart</h2>
            </div>
            <div className="flex items-center gap-2">
              {cart.length > 0 && (
                <button 
                  onClick={clearCart}
                  className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                  title="Clear Cart"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <span className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-bold text-gray-500">
                {cart.length} Items
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {cart.map(item => (
              <motion.div 
                layout
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                key={item.product.id} 
                className="flex items-center justify-between gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-duka-ink truncate">{item.product.name}</p>
                  <p className="text-[10px] font-bold text-duka-teal uppercase tracking-wider">
                    {UGANDA_CURRENCY} {item.product.sellingPrice.toLocaleString()} / unit
                  </p>
                </div>
                <div className="flex items-center gap-3 bg-white p-1 rounded-xl shadow-sm">
                  <button onClick={() => updateQuantity(item.product.id, -1)} className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-duka-ink">
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-4 text-center font-bold text-sm">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.product.id, 1)} className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-duka-ink">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}

            {cart.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-30 py-12">
                <Package className="w-16 h-16 mb-4" />
                <p className="text-xs font-black uppercase tracking-widest">Scan items to start</p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-6 bg-gray-50 border-t border-gray-100 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Grand Total</span>
              <span className="text-2xl font-black text-duka-teal">{UGANDA_CURRENCY} {cartTotal.toLocaleString()}</span>
            </div>
            <PillButton
              disabled={cart.length === 0 || isCheckingOut}
              onClick={handleCheckout}
              className="w-full py-5 text-lg"
              icon={isCheckingOut ? <Loader2 className="w-6 h-6 animate-spin" /> : <CheckCircle2 className="w-6 h-6" />}
            >
              {isCheckingOut ? 'Processing...' : 'Complete Sale'}
            </PillButton>
          </div>
        </div>
      </div>

      {/* Receipt Modal */}
      <AnimatePresence>
        {showReceipt && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[100] bg-duka-ink/95 backdrop-blur-xl flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-md bg-white rounded-[3rem] overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="p-8 flex-1 overflow-y-auto">
                <Receipt 
                  ref={receiptRef}
                  items={cart}
                  total={cartTotal}
                  transactionId={transactionId || ''}
                  shopName="Duka Smart Premium"
                />
              </div>

              <div className="p-8 bg-gray-50 border-t border-gray-100 grid grid-cols-2 gap-4">
                <button
                  onClick={handlePrint}
                  className="flex items-center justify-center gap-3 bg-white border border-gray-200 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-gray-100 transition-all"
                >
                  <Printer className="w-5 h-5" />
                  Print
                </button>
                <PillButton onClick={handleDone} className="w-full">
                  Done
                </PillButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden Print Area */}
      <div className="hidden print:block">
        {showReceipt && (
          <Receipt 
            items={cart}
            total={cartTotal}
            transactionId={transactionId || ''}
            shopName="Duka Smart Premium"
          />
        )}
      </div>
    </div>
  );
}
