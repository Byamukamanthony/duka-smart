/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { X, Camera } from 'lucide-react';

interface Props {
  onScan: (decodedText: string) => void;
  onClose: () => void;
  continuous?: boolean;
}

export default function BarcodeScanner({ onScan, onClose, continuous = false }: Props) {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    scannerRef.current = new Html5QrcodeScanner(
      "reader",
      { 
        fps: 20, 
        qrbox: { width: 280, height: 200 },
        aspectRatio: 1.0,
        showTorchButtonIfSupported: true
      },
      /* verbose= */ false
    );

    scannerRef.current.render(
      (decodedText) => {
        onScan(decodedText);
        if (!continuous && scannerRef.current) {
          scannerRef.current.clear();
        }
      },
      (error) => {
        // console.warn(`Code scan error = ${error}`);
      }
    );

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(error => {
          console.error("Failed to clear html5QrcodeScanner. ", error);
        });
      }
    };
  }, [onScan]);

  return (
    <div className="fixed inset-0 z-[100] bg-duka-ink/90 backdrop-blur-md flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-[2.5rem] overflow-hidden relative shadow-2xl">
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 z-20 w-12 h-12 bg-black/10 text-duka-ink rounded-2xl flex items-center justify-center hover:bg-black/20 transition-all"
        >
          <X className="w-6 h-6" />
        </button>
        
        <div className="p-10 text-center space-y-6">
          <div className="w-20 h-20 bg-gray-50 rounded-[1.5rem] flex items-center justify-center mx-auto">
            <Camera className="w-10 h-10 text-duka-teal" />
          </div>
          
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-duka-ink tracking-tight">Scan Barcode</h2>
            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Point camera at product</p>
          </div>

          <div id="reader" className="w-full rounded-3xl overflow-hidden border-4 border-gray-50 shadow-inner"></div>
          
          <p className="text-[10px] font-bold text-gray-300 uppercase tracking-[0.2em]">Duka Smart Scanner</p>
        </div>
      </div>
    </div>
  );
}
