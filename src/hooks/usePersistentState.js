import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export function usePersistentState(storageKey, initialValue) {
  const [state, setState] = useState(initialValue);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw !== null && isMounted) {
          setState(JSON.parse(raw));
        }
      } catch (error) {
        console.warn(`Lỗi đọc ${storageKey}:`, error);
      } finally {
        if (isMounted) setIsLoaded(true);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [storageKey]);

  useEffect(() => {
    if (!isLoaded) return;
    const save = async () => {
      try {
        await AsyncStorage.setItem(storageKey, JSON.stringify(state));
      } catch (error) {
        console.warn(`Lỗi lưu ${storageKey}:`, error);
      }
    };
    save();
  }, [storageKey, state, isLoaded]);

  return [state, setState, isLoaded];
}
