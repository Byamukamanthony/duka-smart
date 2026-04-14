/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Product, Transaction } from '../types';
import { UGANDA_CURRENCY } from '../constants';
import { format } from 'date-fns';

interface Props {
  items: { product: Product; quantity: number }[];
  total: number;
  transactionId: string;
  shopName: string;
}

export const Receipt = React.forwardRef<HTMLDivElement, Props>(({ items, total, transactionId, shopName }, ref) => {
  return (
    <div ref={ref} className="p-4 bg-white text-black font-mono text-[12px] w-[280px] mx-auto print:m-0 print:w-full">
      <div className="text-center border-b-2 border-dotted border-black pb-4 mb-4">
        <h1 className="text-lg font-black uppercase tracking-tighter">{shopName}</h1>
        <p className="text-[9px] font-bold opacity-80">SMART RETAIL SOLUTIONS</p>
        <div className="mt-2 text-[9px] space-y-0.5">
          <p>Kampala, Uganda</p>
          <p>Tel: +256 700 000 000</p>
          <p>{format(new Date(), 'dd MMM yyyy • HH:mm')}</p>
        </div>
      </div>

      <div className="space-y-1.5 mb-4">
        <div className="flex justify-between font-black text-[9px] uppercase border-b border-black pb-1 mb-1">
          <span className="w-1/2">Description</span>
          <span className="w-1/6 text-center">Qty</span>
          <span className="w-1/3 text-right">Total</span>
        </div>
        {items.map((item, i) => (
          <div key={i} className="flex justify-between text-[10px] leading-tight">
            <span className="w-1/2 truncate">{item.product.name}</span>
            <span className="w-1/6 text-center">{item.quantity}</span>
            <span className="w-1/3 text-right">{(item.product.sellingPrice * item.quantity).toLocaleString()}</span>
          </div>
        ))}
      </div>

      <div className="border-t-2 border-dotted border-black pt-4 space-y-2">
        <div className="flex justify-between font-black text-base">
          <span>TOTAL</span>
          <span>{UGANDA_CURRENCY} {total.toLocaleString()}</span>
        </div>
        
        <div className="flex justify-between text-[9px] opacity-70">
          <span>Items Count:</span>
          <span>{items.reduce((sum, i) => sum + i.quantity, 0)}</span>
        </div>

        <div className="mt-6 text-center space-y-2">
          <p className="text-[8px] font-bold uppercase tracking-widest">*** {transactionId} ***</p>
          <p className="text-[10px] font-black uppercase tracking-[0.2em]">Thank you!</p>
          <p className="text-[8px] italic opacity-50">Please keep this receipt for your records</p>
        </div>
      </div>
      
      <div className="mt-8 pt-4 border-t border-gray-100 text-center text-[7px] opacity-30 uppercase tracking-widest">
        Powered by Duka Smart Premium
      </div>
    </div>
  );
});
