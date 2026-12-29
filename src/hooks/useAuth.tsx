import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, logOutUser, consumeGoogleRedirectResult } from '../lib/firebase';
import {
  checkIsAdmin,
  getOrCreateProfile,
  listMyFavorites,
  listMyNotifications,
  getMyStore,
} from '../lib/db';
import type { AppNotification, Favorite, Profile, Store } from '../types/market';

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  myStore: Store | null;
  favorites: Favorite[];
  notifications: AppNotification[];
  unreadCount: number;
  isAdmin: boolean;
  authReady: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  refreshUserData: () => Promise<void>;
  refreshFavorites: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  logout: () => Promise<void>;
  isFavorite: (targetType: string, targetId: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [myStore, setMyStore] = useState<Store | null>(null);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const loadAccountData = useCallback(async (u: User) => {
    try {
      const [prof, adminFlag, store, favs, notifs] = await Promise.all([
        u.emailVerified
          ? getOrCreateProfile(u.uid, u.email || '', u.displayName || '', u.photoURL || '')
          : Promise.resolve(null),
        checkIsAdmin(u.uid, u.email, u.emailVerified),
        getMyStore(u.uid).catch(() => null),
        listMyFavorites(u.uid).catch(() => []),
        listMyNotifications(u.uid).catch(() => []),
      ]);
      setProfile(prof);
      setIsAdmin(adminFlag);
      setMyStore(store);
      setFavorites(favs);
      setNotifications(notifs);
    } catch (err) {
      console.error('Failed to load user account data:', err);
    }
  }, []);

  useEffect(() => {
    void consumeGoogleRedirectResult().catch((err) => {
      console.error('Google redirect sign-in error:', err);
    });
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        await loadAccountData(nextUser);
      } else {
        setProfile(null);
        setMyStore(null);
        setFavorites([]);
        setNotifications([]);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadAccountData]);

  const refreshUserData = useCallback(async () => {
    if (auth.currentUser) {
      await loadAccountData(auth.currentUser);
    }
  }, [loadAccountData]);

  const refreshFavorites = useCallback(async () => {
    if (!auth.currentUser) return;
    const favs = await listMyFavorites(auth.currentUser.uid).catch(() => []);
    setFavorites(favs);
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!auth.currentUser) return;
    const notifs = await listMyNotifications(auth.currentUser.uid).catch(() => []);
    setNotifications(notifs);
  }, []);

  const logout = useCallback(async () => {
    await logOutUser();
  }, []);

  const isFavorite = useCallback(
    (targetType: string, targetId: string) =>
      favorites.some((f) => f.targetType === targetType && f.targetId === targetId),
    [favorites],
  );

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        myStore,
        favorites,
        notifications,
        unreadCount,
        isAdmin,
        authReady,
        authModalOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        refreshUserData,
        refreshFavorites,
        refreshNotifications,
        logout,
        isFavorite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
