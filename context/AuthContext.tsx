import React, { createContext, useState, useEffect, useCallback, useContext } from 'react';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string) => boolean;
  signup: (name: string, email: string, role: 'student' | 'teacher') => boolean;
  logout: () => void;
  updateUser: (updatedUser: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('skillhive_user');
      if (storedUser) {
        let parsedUser: User = JSON.parse(storedUser);
        // Migration for old user structure
        // @ts-ignore - for checking old 'coins' property
        if (typeof parsedUser.coins !== 'undefined' && typeof parsedUser.appCoins === 'undefined') {
            // @ts-ignore
            parsedUser.appCoins = parsedUser.coins;
            parsedUser.purchasedCoins = 0;
            // @ts-ignore
            delete parsedUser.coins;
        }
        if (!parsedUser.role) {
            parsedUser.role = 'student';
        }
        setUser(parsedUser);
      }
    } catch (error) {
      console.error("Failed to parse user from localStorage", error);
      localStorage.removeItem('skillhive_user');
    }
  }, []);

  const updateUser = useCallback((updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('skillhive_user', JSON.stringify(updatedUser));
    // Also update the global users list
    const users = JSON.parse(localStorage.getItem('skillhive_users') || '{}');
    users[updatedUser.email] = updatedUser;
    localStorage.setItem('skillhive_users', JSON.stringify(users));
  }, []);

  const login = (email: string): boolean => {
    const users = JSON.parse(localStorage.getItem('skillhive_users') || '{}');
    if (users[email]) {
      const userToLogin = users[email];
      if(!userToLogin.role) {
          userToLogin.role = 'student';
      }
      setUser(userToLogin);
      localStorage.setItem('skillhive_user', JSON.stringify(userToLogin));
      return true;
    }
    return false;
  };

  const signup = (name: string, email: string, role: 'student' | 'teacher'): boolean => {
    const users = JSON.parse(localStorage.getItem('skillhive_users') || '{}');
    if (users[email]) {
      return false; // User already exists
    }
    const newUser: User = {
      id: `user_${Date.now()}`,
      name,
      email,
      role,
      interests: { learn: [], teach: [] },
      appCoins: 0,
      purchasedCoins: 0,
      enrolledCourses: [],
      enrolledFacultyCourses: [],
      completedProjects: 0,
      profilePicture: '',
    };
    users[email] = newUser;
    localStorage.setItem('skillhive_users', JSON.stringify(users));
    setUser(newUser);
    localStorage.setItem('skillhive_user', JSON.stringify(newUser));
    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('skillhive_user');
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, signup, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};