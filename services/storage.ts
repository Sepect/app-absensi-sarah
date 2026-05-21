import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';

const KEYS = {
  TOKEN: 'auth_token',
  USER: 'user_data',
};

export const storage = {
  saveAuthData: async (token: string, user: User): Promise<void> => {
    await AsyncStorage.setItem(KEYS.TOKEN, token);
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
  },

  getToken: async (): Promise<string | null> => {
    return await AsyncStorage.getItem(KEYS.TOKEN);
  },

  getUser: async (): Promise<User | null> => {
    const userData = await AsyncStorage.getItem(KEYS.USER);
    if (!userData) return null;
    try {
      return JSON.parse(userData) as User;
    } catch {
      // Corrupted data — clear and return null
      await AsyncStorage.removeItem(KEYS.USER);
      return null;
    }
  },

  clearAuthData: async (): Promise<void> => {
    await AsyncStorage.multiRemove([KEYS.TOKEN, KEYS.USER]);
  },

  isAuthenticated: async (): Promise<boolean> => {
    const token = await AsyncStorage.getItem(KEYS.TOKEN);
    return !!token;
  },
};
