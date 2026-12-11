'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useAuthStore } from '@/store/useAuthStore';
import { useSupabase } from './AuthProvider';
import { ACID, BLACK, INK, INK_2, LINE, SOFT, monoLabel, navLabel } from '@/lib/design';

/** `dark`: the header is over a dark picture, so the button is drawn in white. */
export function UserMenu({ dark = false }: { dark?: boolean } = {}) {
  const ink = dark ? '#fff' : INK;
  const supabase = useSupabase();
  const { user, profile, openAuthModal, isLoading } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setIsOpen(false);
  };

  // Loading state
  if (isLoading) {
    return (
      <div
        className="w-8 h-8 animate-pulse rounded-full"
        style={{ backgroundColor: SOFT }}
      />
    );
  }

  // Not logged in - show sign in button
  if (!user) {
    return (
      <button
        onClick={() => openAuthModal('login')}
        className="min-h-[44px] px-4 py-1.5 whitespace-nowrap border transition-colors duration-200"
        style={{
          ...navLabel,
          color: ink,
          borderColor: ink,
          borderRadius: 999,
          backgroundColor: 'transparent',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = ACID;
          e.currentTarget.style.color = BLACK;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'transparent';
          e.currentTarget.style.color = ink;
        }}
      >
        Sign In
      </button>
    );
  }

  // Logged in - show user menu
  const displayName =
    profile?.display_name || user.email?.split('@')[0] || 'User';
  const initials = displayName.charAt(0).toUpperCase();

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 transition-colors"
      >
        {/* Avatar */}
        {profile?.avatar_url ? (
          <img
            src={profile.avatar_url}
            alt={displayName}
            className="w-8 h-8 object-cover rounded-full"
          />
        ) : (
          <div
            className="w-8 h-8 flex items-center justify-center rounded-full"
            style={{
              ...monoLabel,
              backgroundColor: ACID,
              color: BLACK,
            }}
          >
            {initials}
          </div>
        )}

        {/* Chevron */}
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}
          style={{ color: 'var(--color-textSecondary)' }}
        >
          <path d="M3 4.5l3 3 3-3" />
        </svg>
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-56 py-2 border z-50"
            style={{
              backgroundColor: '#fff',
              borderColor: LINE,
              borderRadius: 16,
            }}
          >
            {/* User info */}
            <div
              className="px-4 py-3 border-b"
              style={{ borderColor: 'var(--color-borderSubtle)' }}
            >
              <p
                className="text-sm font-medium"
                style={{ color: 'var(--color-textPrimary)' }}
              >
                {displayName}
              </p>
              <p
                className="text-xs truncate"
                style={{ color: 'var(--color-textSecondary)' }}
              >
                {user.email}
              </p>
              {profile && (
                <div className="mt-2 flex items-center gap-2">
                  <span
                    className="px-2 py-0.5"
                    style={{
                      ...monoLabel,
                      fontSize: 10,
                      borderRadius: 999,
                      backgroundColor:
                        profile.subscription_tier === 'premium' ? ACID : SOFT,
                      color:
                        profile.subscription_tier === 'premium' ? BLACK : INK_2,
                    }}
                  >
                    {profile.subscription_tier}
                  </span>
                  <span
                    className="text-[10px]"
                    style={{ color: 'var(--color-textSecondary)' }}
                  >
                    {profile.generations_count} generation
                    {profile.generations_count !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
            </div>

            {/* Menu items */}
            <div className="py-1">
              <Link
                href="/dashboard"
                onClick={() => setIsOpen(false)}
                className="block px-4 py-2 text-sm transition-colors"
                style={{ color: 'var(--color-textPrimary)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor =
                    'var(--color-bgSecondary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                My Microseasons
              </Link>

              <Link
                href="/generate"
                onClick={() => setIsOpen(false)}
                className="block px-4 py-2 text-sm transition-colors"
                style={{ color: INK }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor =
                    'var(--color-bgSecondary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                Create New
              </Link>
            </div>

            {/* Sign out */}
            <div
              className="pt-1 border-t"
              style={{ borderColor: 'var(--color-borderSubtle)' }}
            >
              <button
                onClick={handleSignOut}
                className="w-full text-left px-4 py-2 text-sm transition-colors"
                style={{ color: 'var(--color-textSecondary)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor =
                    'var(--color-bgSecondary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                Sign Out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
