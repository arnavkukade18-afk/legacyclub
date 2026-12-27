import * as React from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleAuthProvider,
} from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import type { UserProfile } from '../types/db';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  signIn: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (fullName: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  saveProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = React.useState(false);
  const [authReady, setAuthReady] = React.useState(false);

  const loadUserContext = React.useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }

    const isBootstrap =
      Boolean(firebaseUser.emailVerified) &&
      firebaseUser.email === BOOTSTRAP_ADMIN_EMAIL;

    let adminAccess = isBootstrap;
    if (!adminAccess && firebaseUser.emailVerified) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        adminAccess = adminSnap.exists();
      } catch {
        adminAccess = false;
      }
    }
    setIsAdmin(adminAccess);

    try {
      const profileRef = doc(db, 'profiles', firebaseUser.uid);
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        const now = new Date().toISOString();
        const fallbackName =
          firebaseUser.displayName?.trim() ||
          firebaseUser.email?.split('@')[0] ||
          'Builder';
        const freshProfile: UserProfile = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          fullName: fallbackName,
          phone: '',
          dob: '',
          collegeOrCompany: '',
          city: '',
          country: 'India',
          isUnder18: false,
          guardianName: '',
          guardianConsent: false,
          publicShowcaseConsent: false,
          designation: adminAccess ? 'Platform Administrator' : '',
          avatarUrl: firebaseUser.photoURL || '',
          role: adminAccess ? 'admin' : 'participant',
          profileComplete: false,
          tokenBalance: 0,
          createdAt: now,
          updatedAt: now,
        };
        await setDoc(profileRef, freshProfile);
        setProfile(freshProfile);
      }
    } catch (error) {
      console.error('Failed to load or initialize profile:', error);
    }
  }, []);

  React.useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      setUser(firebaseUser);
      await loadUserContext(firebaseUser);

      if (firebaseUser) {
        const profileRef = doc(db, 'profiles', firebaseUser.uid);
        unsubProfile = onSnapshot(
          profileRef,
          (snap) => {
            if (snap.exists()) {
              setProfile(snap.data() as UserProfile);
            }
          },
          (err) => {
            console.warn('Profile live listener error:', err);
          }
        );
      }

      setAuthReady(true);
    });

    return () => {
      if (unsubProfile) unsubProfile();
      unsubAuth();
    };
  }, [loadUserContext]);

  const signIn = React.useCallback(async () => {
    await signInWithPopup(auth, googleAuthProvider);
  }, []);

  const signInWithEmail = React.useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpWithEmail = React.useCallback(
    async (fullName: string, email: string, password: string) => {
      const cleanName = fullName.trim() || email.trim().split('@')[0] || 'Builder';
      const cleanEmail = email.trim().toLowerCase();
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      try {
        await updateProfile(cred.user, { displayName: cleanName });
      } catch {
        // Non-fatal if displayName update fails
      }

      const now = new Date().toISOString();
      const freshProfile: UserProfile = {
        uid: cred.user.uid,
        email: cleanEmail,
        fullName: cleanName,
        phone: '',
        dob: '',
        collegeOrCompany: '',
        city: '',
        country: 'India',
        isUnder18: false,
        guardianName: '',
        guardianConsent: false,
        publicShowcaseConsent: false,
        designation: '',
        avatarUrl: '',
        role: 'participant',
        profileComplete: false,
        tokenBalance: 0,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(doc(db, 'profiles', cred.user.uid), freshProfile);
      setProfile(freshProfile);
    },
    []
  );

  const resetPassword = React.useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const logout = React.useCallback(async () => {
    await signOut(auth);
  }, []);

  const refreshProfile = React.useCallback(async () => {
    await loadUserContext(auth.currentUser);
  }, [loadUserContext]);

  const saveProfile = React.useCallback(
    async (updates: Partial<UserProfile>) => {
      const current = auth.currentUser;
      if (!current) throw new Error('Sign in required.');
      const ref = doc(db, 'profiles', current.uid);
      const now = new Date().toISOString();
      const base = profile || {
        uid: current.uid,
        email: current.email || '',
        fullName: current.displayName || 'Builder',
        phone: '',
        dob: '',
        collegeOrCompany: '',
        city: '',
        country: 'India',
        isUnder18: false,
        guardianName: '',
        guardianConsent: false,
        publicShowcaseConsent: false,
        designation: '',
        avatarUrl: current.photoURL || '',
        role: isAdmin ? 'admin' : 'participant',
        profileComplete: false,
        createdAt: now,
      };

      const next: UserProfile = {
        ...base,
        ...updates,
        uid: current.uid,
        email: base.email,
        role: base.role,
        updatedAt: now,
      };

      try {
        if (profile) {
          const allowedUpdates = {
            fullName: updates.fullName ?? profile.fullName,
            phone: updates.phone ?? profile.phone,
            dob: updates.dob ?? profile.dob,
            collegeOrCompany: updates.collegeOrCompany ?? profile.collegeOrCompany,
            city: updates.city ?? profile.city,
            country: updates.country ?? profile.country,
            isUnder18: updates.isUnder18 ?? profile.isUnder18,
            guardianName: updates.guardianName ?? profile.guardianName,
            guardianConsent: updates.guardianConsent ?? profile.guardianConsent,
            publicShowcaseConsent: updates.publicShowcaseConsent ?? profile.publicShowcaseConsent,
            avatarUrl: updates.avatarUrl ?? profile.avatarUrl,
            profileComplete: updates.profileComplete ?? profile.profileComplete,
            updatedAt: now,
          };
          await updateDoc(ref, allowedUpdates);
          setProfile({ ...profile, ...allowedUpdates });
        } else {
          const fresh: UserProfile = {
            ...next,
            tokenBalance: 0,
          };
          await setDoc(ref, fresh);
          setProfile(fresh);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `profiles/${current.uid}`);
      }
    },
    [profile, isAdmin]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        signIn,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        logout,
        refreshProfile,
        saveProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
