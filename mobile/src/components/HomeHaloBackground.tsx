import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Path } from 'react-native-svg';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import { useTheme } from '../context/ThemeContext';

// Organic amoeba path kept well inside the 200x200 viewBox so gradient fades to 0 before any edge
const AMOEBA_PATH =
  'M100,26 C132,24 162,42 168,74 C174,106 158,144 128,162 C98,180 60,168 40,140 C20,112 28,74 52,48 C70,30 82,28 100,26 Z';

/**
 * Single soft-feathered amoeba gradient halo with:
 * - Gyroscope (instant angular velocity impulse + jelly slosh) + auto-calibrated Accelerometer tilt
 * - Volume-preserving squeezy/squish bounce when hitting screen edges
 * - Zero visible boundary (multi-stop Gaussian radial falloff)
 */
export const HomeHaloBackground: React.FC = () => {
  const { width, height } = useWindowDimensions();
  const { isDark } = useTheme();

  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(height * 0.14)).current;
  const sx = useRef(new Animated.Value(1)).current;
  const sy = useRef(new Animated.Value(1)).current;
  const rot = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    let gyroVx = 0;
    let gyroVy = 0;
    let tiltDx = 0;
    let tiltDy = 0;
    let baseAccelX: number | null = null;
    let baseAccelY: number | null = null;
    let gyroSub: { remove: () => void } | null = null;
    let accelSub: { remove: () => void } | null = null;

    Gyroscope.isAvailableAsync()
      .then((available) => {
        if (!available || !active) return;
        Gyroscope.setUpdateInterval(20);
        gyroSub = Gyroscope.addListener(({ x, y }) => {
          // y = roll left/right, x = pitch up/down (rad/s)
          gyroVx += y * 1.15;
          gyroVy += x * 1.15;
        });
      })
      .catch(() => {});

    Accelerometer.isAvailableAsync()
      .then((available) => {
        if (!available || !active) return;
        Accelerometer.setUpdateInterval(33);
        accelSub = Accelerometer.addListener(({ x, y }) => {
          // Auto-calibrate resting hold angle & slowly adapt so it never pins to one edge
          if (baseAccelX === null || baseAccelY === null) {
            baseAccelX = x;
            baseAccelY = y;
          } else {
            baseAccelX = baseAccelX * 0.992 + x * 0.008;
            baseAccelY = baseAccelY * 0.992 + y * 0.008;
          }
          const dx = x - baseAccelX;
          const dy = y - baseAccelY;
          tiltDx = tiltDx * 0.75 + dx * 0.25;
          tiltDy = tiltDy * 0.75 + dy * 0.25;
        });
      })
      .catch(() => {});

    const maxX = Math.max(width * 0.34, 90);
    const minY = -height * 0.06;
    const maxY = Math.max(height * 0.56, 220);

    let px = 0;
    let py = height * 0.14;
    let vx = 1.0;
    let vy = 0.8;
    let curSx = 1;
    let curSy = 1;
    let targetSx = 1;
    let targetSy = 1;
    let angle = 0;
    let t = 0;
    let rafId = 0;

    const tick = () => {
      if (!active) return;
      t += 0.016;

      const wanderX = Math.sin(t * 0.73) * 0.04 + Math.cos(t * 1.19) * 0.02;
      const wanderY = Math.cos(t * 0.61) * 0.04 + Math.sin(t * 1.07) * 0.02;

      // Apply gyro impulse + calibrated tilt + organic wander
      vx = vx * 0.975 + wanderX + gyroVx * 0.38 + tiltDx * 0.55;
      vy = vy * 0.975 + wanderY + gyroVy * 0.38 - tiltDy * 0.55;

      // Decay gyro impulse smoothly & add subtle slosh squish on fast phone movement
      const gyroMag = Math.abs(gyroVx) + Math.abs(gyroVy);
      if (gyroMag > 0.6) {
        if (Math.abs(gyroVx) > Math.abs(gyroVy)) {
          targetSx = Math.min(1.32, 1 + gyroMag * 0.06);
          targetSy = Math.max(0.74, 1 - gyroMag * 0.05);
        } else {
          targetSy = Math.min(1.32, 1 + gyroMag * 0.06);
          targetSx = Math.max(0.74, 1 - gyroMag * 0.05);
        }
      }
      gyroVx *= 0.82;
      gyroVy *= 0.82;

      const maxSpeed = 6.5;
      vx = Math.max(-maxSpeed, Math.min(maxSpeed, vx));
      vy = Math.max(-maxSpeed, Math.min(maxSpeed, vy));

      px += vx;
      py += vy;

      const breathX = 1 + Math.sin(t * 1.3) * 0.12;
      const breathY = 1 - Math.sin(t * 1.3) * 0.12;

      // Edge collision -> volume-preserving squeezy squish!
      if (px <= -maxX) {
        px = -maxX;
        vx = Math.abs(vx) * 0.82 + 0.6;
        targetSx = 0.6;
        targetSy = 1.4;
      } else if (px >= maxX) {
        px = maxX;
        vx = -Math.abs(vx) * 0.82 - 0.6;
        targetSx = 0.6;
        targetSy = 1.4;
      }

      if (py <= minY) {
        py = minY;
        vy = Math.abs(vy) * 0.82 + 0.55;
        targetSx = 1.4;
        targetSy = 0.6;
      } else if (py >= maxY) {
        py = maxY;
        vy = -Math.abs(vy) * 0.82 - 0.55;
        targetSx = 1.4;
        targetSy = 0.6;
      }

      targetSx += (breathX - targetSx) * 0.09;
      targetSy += (breathY - targetSy) * 0.09;
      curSx += (targetSx - curSx) * 0.2;
      curSy += (targetSy - curSy) * 0.2;

      angle = (angle + 0.22 + (vx + vy) * 0.12) % 360;

      tx.setValue(px);
      ty.setValue(py);
      sx.setValue(curSx);
      sy.setValue(curSy);
      rot.setValue(angle);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      gyroSub?.remove();
      accelSub?.remove();
    };
  }, [width, height, tx, ty, sx, sy, rot]);

  const haloSize = Math.max(width * 1.35, 480);

  const rotateDeg = rot.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container} pointerEvents="none">
      <Animated.View
        style={[
          styles.haloWrap,
          {
            width: haloSize,
            height: haloSize,
            top: -haloSize * 0.08,
            left: (width - haloSize) / 2,
            transform: [
              { translateX: tx },
              { translateY: ty },
              { scaleX: sx },
              { scaleY: sy },
              { rotate: rotateDeg },
            ],
          },
        ]}
      >
        <Svg width={haloSize} height={haloSize} viewBox="0 0 200 200">
          <Defs>
            {/* Outer soft Gaussian-like feather */}
            <RadialGradient id="amoebaOuterBlur" cx="50%" cy="50%" r="48%">
              <Stop
                offset="0%"
                stopColor="#cc785c"
                stopOpacity={isDark ? '0.28' : '0.23'}
              />
              <Stop
                offset="35%"
                stopColor="#f59e0b"
                stopOpacity={isDark ? '0.14' : '0.11'}
              />
              <Stop
                offset="68%"
                stopColor="#cc785c"
                stopOpacity={isDark ? '0.035' : '0.025'}
              />
              <Stop offset="90%" stopColor="#cc785c" stopOpacity="0" />
              <Stop offset="100%" stopColor="#cc785c" stopOpacity="0" />
            </RadialGradient>

            {/* Inner warm core */}
            <RadialGradient id="amoebaInnerCore" cx="48%" cy="46%" r="36%">
              <Stop
                offset="0%"
                stopColor="#cc785c"
                stopOpacity={isDark ? '0.25' : '0.20'}
              />
              <Stop
                offset="45%"
                stopColor="#e08a6e"
                stopOpacity={isDark ? '0.08' : '0.06'}
              />
              <Stop offset="85%" stopColor="#cc785c" stopOpacity="0" />
              <Stop offset="100%" stopColor="#cc785c" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Path d={AMOEBA_PATH} fill="url(#amoebaOuterBlur)" />
          <Path d={AMOEBA_PATH} fill="url(#amoebaInnerCore)" />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  haloWrap: {
    position: 'absolute',
  },
});
