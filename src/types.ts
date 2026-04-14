/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Shop {
  id: string;
  ownerName: string;
  shopName: string;
  phone: string;
  location: string;
  createdAt: any; // Firestore Timestamp
  subscriptionStatus: 'free' | 'paid';
}

export interface Product {
  id: string;
  name: string;
  category: string;
  unit: string;
  buyingPrice: number;
  sellingPrice: number;
  currentStock: number;
  lowStockThreshold: number;
  criticalThreshold: number;
  supplierId?: string;
  barcode?: string;
  imageUrl?: string;
  updatedAt: any; // Firestore Timestamp
}

export interface Transaction {
  id: string;
  type: 'sale' | 'restock';
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalValue: number;
  note?: string;
  createdAt: any; // Firestore Timestamp
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  category: string;
  notes?: string;
}

export interface Alert {
  id: string;
  productId: string;
  productName: string;
  alertType: 'low' | 'critical';
  triggeredAt: any; // Firestore Timestamp
  resolved: boolean;
}
