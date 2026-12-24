import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { View, Animated, Easing, Dimensions, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkTheme, lightTheme, getThemeColors, BrandTheme, ThemeColors } from '../theme/colors';
import { ThemeMode } from '../types';

const THEME_STORAGE_KEY = 'stutosed-theme';
const BRAND_STORAGE_KEY = 'stutosed-brand-theme';
const HALO_HEIGHT = 120;

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  brandTheme: BrandTheme;
  colors: ThemeColors;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  setBrandTheme: (brand: BrandTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  isDark: false,
  brandTheme: 'default',
  colors: lightTheme,
  toggleTheme: () => {},
  setTheme: () => {},
  setBrandTheme: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [brandTheme, setBrandThemeState] = useState<BrandTheme>('default');
  const [sweepPrevBg, setSweepPrevBg] = useState<string | null>(null);
  const sweepY = useRef(new Animated.Value(0)).current;
  const sweepOpacity = useRef(new Animated.Value(1)).current;
  const sweepSeqRef = useRef(0);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark') {
          setThemeState(saved);
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(BRAND_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'default' || saved === 'stumaa') {
          setBrandThemeState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setBrandTheme = useCallback((brand: BrandTheme) => {
    setBrandThemeState(brand);
    AsyncStorage.setItem(BRAND_STORAGE_KEY, brand).catch(() => {});
    if (brand === 'stumaa') {
      setThemeState('dark');
      AsyncStorage.setItem(THEME_STORAGE_KEY, 'dark').catch(() => {});
    }
  }, []);

  const triggerTopToBottomSweep = useCallback(
    (fromMode: ThemeMode) => {
      const screenH = Dimensions.get('window').height || 900;
      const fromBg = fromMode === 'dark' ? darkTheme.bg : lightTheme.bg;
      const seq = ++sweepSeqRef.current;

      setSweepPrevBg(fromBg);
      sweepY.setValue(0);
      sweepOpacity.setValue(1);

      Animated.parallel([
        Animated.timing(sweepY, {
          toValue: screenH + HALO_HEIGHT,
          duration: 950,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(740),
          Animated.timing(sweepOpacity, {
            toValue: 0,
            duration: 210,
            useNativeDriver: true,
          }),
        ]),
      ]).start(() => {
        if (sweepSeqRef.current === seq) {
          setSweepPrevBg(null);
        }
      });
    },
    [sweepY, sweepOpacity]
  );

  const setTheme = useCallback(
    (mode: ThemeMode) => {
      setThemeState((prev) => {
        if (prev !== mode) {
          triggerTopToBottomSweep(prev);
        }
        AsyncStorage.setItem(THEME_STORAGE_KEY, mode).catch(() => {});
        return mode;
      });
    },
    [triggerTopToBottomSweep]
  );

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      triggerTopToBottomSweep(prev);
      AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, [triggerTopToBottomSweep]);

  const colors = getThemeColors(theme, brandTheme);
  const screenH = Dimensions.get('window').height || 900;

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        brandTheme,
        colors,
        toggleTheme,
        setTheme,
        setBrandTheme,
      }}
    >
      <View style={styles.root}>
        {children}
        {sweepPrevBg !== null && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.sweepOverlay,
              {
                height: screenH + HALO_HEIGHT,
                opacity: sweepOpacity,
                transform: [{ translateY: sweepY }],
              },
            ]}
          >
            <Svg width="100%" height={HALO_HEIGHT} preserveAspectRatio="none">
              <Defs>
                <LinearGradient id="mobileThemeHaloGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor="#e86238" stopOpacity="0" />
                  <Stop offset="35%" stopColor="#e86238" stopOpacity="0.65" />
                  <Stop offset="68%" stopColor="#cc785c" stopOpacity="0.88" />
                  <Stop offset="100%" stopColor={sweepPrevBg} stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height={HALO_HEIGHT} fill="url(#mobileThemeHaloGrad)" />
            </Svg>
            <View style={{ flex: 1, backgroundColor: sweepPrevBg }} />
          </Animated.View>
        )}
      </View>
    </ThemeContext.Provider>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  sweepOverlay: {
    position: 'absolute',
    top: -HALO_HEIGHT,
    left: 0,
    right: 0,
    zIndex: 9999,
  },
});

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
