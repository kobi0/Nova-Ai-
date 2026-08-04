
import { useCallback } from 'react';

export const useHaptics = () => {
  const vibrate = useCallback((pattern: number | number[]) => {
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {
        // Silent fail if blocked by browser
      }
    }
  }, []);

  return {
    light: () => vibrate(10),
    medium: () => vibrate(20),
    heavy: () => vibrate(40),
    success: () => vibrate([10, 30, 10]),
    error: () => vibrate([50, 100, 50, 100, 50]),
    pulse: () => vibrate([100, 50, 100])
  };
};
