import React, { useState } from 'react';
import { 
  LogIn, 
  Mail, 
  Lock, 
  ArrowRight, 
  Github,
  Chrome,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { motion } from 'motion/react';
import { GlassCard } from './ui/GlassCard';
import { PillButton } from './ui/PillButton';
import { auth, GoogleAuthProvider, signInWithPopup } from '../firebase';
import { toast } from 'sonner';

export default function Auth() {
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      toast.success('Welcome to Duka Premium');
    } catch (error: any) {
      console.error('Auth error:', error);
      toast.error(error.message || 'Failed to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden bg-white">
      {/* Background Decorations */}
      <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] bg-duka-teal/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] bg-duka-orange/5 rounded-full blur-[120px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md space-y-12 relative z-10"
      >
        {/* Logo Section */}
        <div className="flex flex-col items-center text-center space-y-6">
          <motion.div 
            animate={{ 
              y: [0, -10, 0],
              rotate: [0, 5, 0]
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="w-24 h-24 bg-gradient-to-br from-duka-teal to-duka-emerald rounded-[32px] flex items-center justify-center shadow-2xl shadow-duka-teal/30"
          >
            <Zap className="w-12 h-12 text-white fill-white" />
          </motion.div>
          <div className="space-y-2">
            <h1 className="text-5xl font-black text-duka-ink tracking-tighter uppercase">Duka</h1>
            <p className="text-sm font-medium text-gray-400 max-w-[240px] mx-auto leading-relaxed">
              The intelligent operating system for modern African commerce.
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <GlassCard className="p-8 space-y-8 shadow-2xl border-white/40">
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 w-5 h-5" />
                <input 
                  type="email" 
                  placeholder="Email address"
                  className="w-full pl-12 pr-6 py-4 rounded-2xl bg-gray-50/50 border border-gray-100 outline-none focus:ring-2 focus:ring-duka-teal transition-all font-medium"
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 w-5 h-5" />
                <input 
                  type="password" 
                  placeholder="Password"
                  className="w-full pl-12 pr-6 py-4 rounded-2xl bg-gray-50/50 border border-gray-100 outline-none focus:ring-2 focus:ring-duka-teal transition-all font-medium"
                />
              </div>
            </div>

            <PillButton className="w-full py-5 text-lg uppercase tracking-widest">
              Sign In
              <ArrowRight className="w-5 h-5" />
            </PillButton>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-100"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase tracking-widest font-black text-gray-300">
              <span className="bg-white px-4">Or continue with</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <PillButton 
              variant="secondary" 
              className="py-4" 
              icon={<Chrome className="w-5 h-5" />}
              onClick={handleGoogleSignIn}
              disabled={loading}
            >
              Google
            </PillButton>
            <PillButton variant="secondary" className="py-4" icon={<Github className="w-5 h-5" />}>
              GitHub
            </PillButton>
          </div>
        </GlassCard>

        {/* Footer Info */}
        <div className="flex items-center justify-center gap-2 text-gray-300">
          <ShieldCheck className="w-4 h-4" />
          <p className="text-[10px] font-black uppercase tracking-widest">Enterprise Grade Security</p>
        </div>
      </motion.div>
    </div>
  );
}
