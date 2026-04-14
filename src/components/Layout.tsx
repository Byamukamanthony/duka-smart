/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  Home, 
  ScanLine, 
  History,
  Settings,
  LogOut,
  Bell
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';
import { auth, signOut } from '../firebase';
import { toast } from 'sonner';

export default function Layout() {
  const navigate = useNavigate();
  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/scan', icon: ScanLine, label: 'Scan' },
    { to: '/history', icon: History, label: 'History' },
  ];

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success('Logged out successfully');
      navigate('/auth');
    } catch (error) {
      toast.error('Failed to logout');
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Background Decorations */}
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-duka-teal/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-duka-emerald/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Header */}
      <header className="glass sticky top-0 z-50 px-6 py-4 flex items-center justify-between mx-4 mt-4 rounded-3xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-duka-teal to-duka-emerald text-white rounded-2xl flex items-center justify-center shadow-lg shadow-duka-teal/20">
            <img src={auth.currentUser?.photoURL || "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"} alt="Avatar" className="w-8 h-8 rounded-lg" />
          </div>
          <div className="space-y-0">
            <h1 className="text-base font-black tracking-tight text-duka-ink truncate max-w-[120px]">
              {auth.currentUser?.displayName || 'The Utilitarian Sovereign'}
            </h1>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={handleLogout}
            className="w-10 h-10 glass rounded-2xl flex items-center justify-center text-duka-ink/60 hover:text-red-500 transition-all"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-32 overflow-y-auto max-w-lg mx-auto w-full px-6 pt-8">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <div className="fixed bottom-6 left-6 right-6 z-50 flex justify-center">
        <nav className="glass rounded-[32px] flex items-center gap-2 p-2 max-w-sm w-full shadow-2xl">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => cn(
                "flex-1 flex flex-col items-center justify-center gap-1 py-3 rounded-[24px] transition-all duration-500 relative overflow-hidden",
                isActive 
                  ? "text-duka-teal" 
                  : "text-gray-400 hover:text-gray-600"
              )}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.div 
                      layoutId="nav-pill"
                      className="absolute inset-0 bg-duka-orange/10 rounded-[24px]"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                  <item.icon className={cn(
                    "w-6 h-6 z-10 transition-transform duration-300",
                    isActive && "scale-110"
                  )} />
                  <span className={cn(
                    "text-[10px] font-black uppercase tracking-widest z-10 transition-all duration-300",
                    isActive ? "opacity-100" : "opacity-60"
                  )}>
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
