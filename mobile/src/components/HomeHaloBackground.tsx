import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const PAPER_TEXTURE = require('../../assets/paper-texture.jpg');

/**
 * Clean subtle warm paper texture background in Light Mode; clean solid surface in Dark Mode.
 */
export const HomeHaloBackground: React.FC = () => {
  const { isDark } = useTheme();

  if (isDark) {
    return null;
  }

  return (
    <View style={styles.container} pointerEvents="none">
      <Image
        source={PAPER_TEXTURE}
        style={styles.paperImage}
        resizeMode="cover"
      />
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
    zIndex: 0,
  },
  paperImage: {
    width: '100%',
    height: '100%',
    opacity: 0.48,
  },
});
