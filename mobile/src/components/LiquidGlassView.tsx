import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';

interface LiquidGlassViewProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  borderRadius?: number;
  blurIntensity?: number;
  tintOpacity?: number;
  chromAberration?: boolean;
}

/**
 * Native React Native Liquid Glass surface:
 * Translucent glass body (never opaque dark paint) + live BlurView +
 * 3D directional specular bevel rim + diagonal light reflection sheen.
 */
export const LiquidGlassView: React.FC<LiquidGlassViewProps> = ({
  children,
  style,
  contentStyle,
  borderRadius = 20,
  blurIntensity,
  tintOpacity,
}) => {
  const { isDark } = useTheme();
  const resolvedBlur = blurIntensity ?? (isDark ? 32 : 55);
  const resolvedWhiteTint = tintOpacity !== undefined
    ? (isDark ? Math.min(0.12, tintOpacity * 0.2) : tintOpacity)
    : (isDark ? 0.055 : 0.48);

  return (
    <View
      style={[
        styles.outer,
        {
          borderRadius,
          borderTopColor: isDark ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.95)',
          borderLeftColor: isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.85)',
          borderRightColor: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(204, 120, 92, 0.20)',
          borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(204, 120, 92, 0.18)',
        },
        style,
      ]}
    >
      <BlurView
        intensity={resolvedBlur}
        tint={isDark ? 'dark' : 'light'}
        blurMethod="dimezisBlurViewSdk31Plus"
        style={StyleSheet.absoluteFill}
      />

      {/* Pure translucent glass fill so background amoeba & glow refract visibly */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isDark
              ? `rgba(255, 255, 255, ${resolvedWhiteTint})`
              : `rgba(255, 255, 255, ${resolvedWhiteTint})`,
          },
        ]}
      />

      {/* Diagonal specular glass reflection & bevel highlight */}
      <Svg
        pointerEvents="none"
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id="lgBevelSheen" x1="0" y1="0" x2="0.85" y2="1">
            <Stop
              offset="0%"
              stopColor="#ffffff"
              stopOpacity={isDark ? '0.20' : '0.68'}
            />
            <Stop
              offset="32%"
              stopColor="#ffffff"
              stopOpacity={isDark ? '0.06' : '0.22'}
            />
            <Stop
              offset="68%"
              stopColor="#ffffff"
              stopOpacity={isDark ? '0.01' : '0.04'}
            />
            <Stop
              offset="100%"
              stopColor="#ffffff"
              stopOpacity={isDark ? '0.06' : '0.24'}
            />
          </LinearGradient>
        </Defs>
        <Rect
          width="100%"
          height="100%"
          rx={borderRadius}
          ry={borderRadius}
          fill="url(#lgBevelSheen)"
        />
      </Svg>

      <View style={[styles.content, contentStyle]}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  content: {
    position: 'relative',
    zIndex: 2,
  },
});
