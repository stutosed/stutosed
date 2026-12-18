import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  TouchableOpacity,
  PanResponder,
  Platform,
} from 'react-native';
import {
  createBottomTabNavigator,
  BottomTabBarProps,
  BottomTabNavigationOptions,
} from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { BottomTabParamList, RootStackParamList } from '../types';
import { useTheme } from '../context/ThemeContext';
import { HomeScreen } from '../screens/HomeScreen';
import { CoursesScreen } from '../screens/CoursesScreen';
import { LibraryScreen } from '../screens/LibraryScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { CourseDetailScreen } from '../screens/CourseDetailScreen';
import { GovtExamsScreen } from '../screens/GovtExamsScreen';
import { GateScreen } from '../screens/GateScreen';
import { HelpScreen } from '../screens/HelpScreen';
import { Home, Layers, BookOpen, User } from 'lucide-react-native';

const Tab = createBottomTabNavigator<BottomTabParamList>();

function createTabStack(
  rootName: string,
  RootComponent: React.ComponentType<any>
): React.FC {
  const InnerStack = createNativeStackNavigator<Record<string, object | undefined>>();

  const TabStackNavigator: React.FC = () => {
    const { colors } = useTheme();
    return (
      <InnerStack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'ios_from_right',
          animationDuration: 260,
          gestureEnabled: true,
        }}
      >
        <InnerStack.Screen name={rootName} component={RootComponent} />
        <InnerStack.Screen name="CourseDetail" component={CourseDetailScreen} />
        <InnerStack.Screen name="GovtExams" component={GovtExamsScreen} />
        <InnerStack.Screen name="Gate" component={GateScreen} />
        <InnerStack.Screen name="Help" component={HelpScreen} />
      </InnerStack.Navigator>
    );
  };

  return TabStackNavigator;
}

const HomeStack = createTabStack('HomeRoot', HomeScreen);
const CoursesStack = createTabStack('CoursesRoot', CoursesScreen);
const LibraryStack = createTabStack('LibraryRoot', LibraryScreen);
const ProfileStack = createTabStack('ProfileRoot', ProfileScreen);

export type TabInnerRoutes = keyof Pick<
  RootStackParamList,
  'CourseDetail' | 'GovtExams' | 'Gate' | 'Help'
>;

const tabSceneInterpolator: NonNullable<BottomTabNavigationOptions['sceneStyleInterpolator']> = ({
  current,
}) => ({
  sceneStyle: {
    opacity: 1,
    transform: [
      {
        translateX: current.progress.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: [-24, 0, 24],
        }),
      },
      {
        scale: current.progress.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: [0.985, 1, 0.985],
        }),
      },
    ],
  },
});

const TAB_ICONS: Record<string, typeof Home> = {
  HomeTab: Home,
  CoursesTab: Layers,
  LibraryTab: BookOpen,
  ProfileTab: User,
};

const TAB_LABELS: Record<string, string> = {
  HomeTab: 'Home',
  CoursesTab: 'Courses',
  LibraryTab: 'Library',
  ProfileTab: 'Profile',
};

const LiquidGlassTabBar: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 10) + 6;
  const tabCount = state.routes.length;

  const [barWidth, setBarWidth] = useState(0);
  const slotWidth = barWidth > 0 ? (barWidth - 14) / tabCount : 0;

  const lensX = useRef(new Animated.Value(0)).current;
  const lensTravel = useRef(new Animated.Value(0)).current;
  const isDraggingRef = useRef(false);
  const dragStartSlotRef = useRef(state.index);
  const slotWidthRef = useRef(0);
  slotWidthRef.current = slotWidth;

  const animateLensToIndex = (targetIdx: number, withSwell = true) => {
    const sw = slotWidthRef.current;
    if (sw <= 0) return;

    if (withSwell) {
      Animated.sequence([
        Animated.timing(lensTravel, {
          toValue: 1,
          duration: 110,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(lensTravel, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.timing(lensTravel, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }

    Animated.spring(lensX, {
      toValue: targetIdx * sw,
      damping: 17,
      stiffness: 220,
      mass: 0.85,
      useNativeDriver: true,
    }).start();
  };

  useEffect(() => {
    if (slotWidth > 0 && !isDraggingRef.current) {
      animateLensToIndex(state.index, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.index, slotWidth]);

  const navigateToIndex = (idx: number) => {
    const route = state.routes[idx];
    if (!route) return;
    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });
    if (!event.defaultPrevented && state.index !== idx) {
      navigation.navigate(route.name);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 6,
      onPanResponderGrant: (evt) => {
        isDraggingRef.current = true;
        dragStartSlotRef.current = state.index;
        const sw = slotWidthRef.current;
        if (sw > 0) {
          const touchX = evt.nativeEvent.locationX - 8;
          const pressedIdx = Math.max(0, Math.min(tabCount - 1, Math.floor(touchX / sw)));
          if (pressedIdx !== state.index) {
            Animated.spring(lensX, {
              toValue: pressedIdx * sw,
              damping: 18,
              stiffness: 260,
              useNativeDriver: true,
            }).start();
            dragStartSlotRef.current = pressedIdx;
          }
        }
        Animated.timing(lensTravel, {
          toValue: 1,
          duration: 110,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      },
      onPanResponderMove: (_, gesture) => {
        const sw = slotWidthRef.current;
        if (sw <= 0) return;
        const maxX = sw * (tabCount - 1);
        const nextX = Math.max(0, Math.min(maxX, dragStartSlotRef.current * sw + gesture.dx));
        lensX.setValue(nextX);
      },
      onPanResponderRelease: (_, gesture) => {
        isDraggingRef.current = false;
        const sw = slotWidthRef.current;
        if (sw <= 0) return;
        const rawPos = dragStartSlotRef.current * sw + gesture.dx;
        const targetIdx = Math.max(0, Math.min(tabCount - 1, Math.round(rawPos / sw)));
        animateLensToIndex(targetIdx, false);
        navigateToIndex(targetIdx);
      },
      onPanResponderTerminate: () => {
        isDraggingRef.current = false;
        animateLensToIndex(state.index, false);
      },
    })
  ).current;

  const lensScaleX = lensTravel.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.04],
  });
  const lensScaleY = lensTravel.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });
  const restingOpacity = lensTravel.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.25],
  });

  return (
    <View
      style={[
        styles.pillOuter,
        {
          bottom: bottomOffset,
          borderTopColor: isDark ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.95)',
          borderLeftColor: isDark ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.85)',
          borderRightColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
          borderBottomColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)',
        },
      ]}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && Math.abs(w - barWidth) > 1) {
          setBarWidth(w);
          const sw = (w - 14) / tabCount;
          lensX.setValue(state.index * sw);
        }
      }}
      {...panResponder.panHandlers}
    >
      <BlurView
        intensity={isDark ? 36 : 65}
        tint={isDark ? 'dark' : 'light'}
        blurMethod="dimezisBlurViewSdk31Plus"
        style={StyleSheet.absoluteFill}
      />

      {/* Translucent glass body */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : 'rgba(255, 255, 255, 0.54)',
          },
        ]}
      />

      {/* Traveling Liquid Glass Lens */}
      {slotWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.glassLens,
            {
              width: Math.max(0, slotWidth - 4),
              borderColor: isDark
                ? 'rgba(255, 255, 255, 0.22)'
                : 'rgba(255, 255, 255, 0.85)',
              transform: [
                { translateX: lensX },
                { scaleX: lensScaleX },
                { scaleY: lensScaleY },
              ],
            },
          ]}
        >
          {/* Resting frosted glass pill highlight */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.lensSheen,
              {
                opacity: restingOpacity,
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.10)'
                  : 'rgba(255, 255, 255, 0.58)',
              },
            ]}
          />
          {/* Clear refractive glass sheen when pressed/traveling */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.lensSheen,
              {
                opacity: lensTravel,
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.22)'
                  : 'rgba(255, 255, 255, 0.78)',
              },
            ]}
          />
        </Animated.View>
      )}

      {/* Tab Items */}
      <View style={styles.tabsRow}>
        {state.routes.map((route, idx) => {
          const focused = state.index === idx;
          const IconComp = TAB_ICONS[route.name] || Home;
          const label = TAB_LABELS[route.name] || route.name;
          const tintColor = focused ? colors.accent : colors.textDim;

          return (
            <TouchableOpacity
              key={route.key}
              style={styles.tabItem}
              activeOpacity={0.85}
              onPressIn={() => {
                Animated.timing(lensTravel, {
                  toValue: 1,
                  duration: 100,
                  easing: Easing.out(Easing.cubic),
                  useNativeDriver: true,
                }).start();
              }}
              onPressOut={() => {
                if (!isDraggingRef.current) {
                  Animated.timing(lensTravel, {
                    toValue: 0,
                    duration: 200,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: true,
                  }).start();
                }
              }}
              onPress={() => navigateToIndex(idx)}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
            >
              <IconComp
                size={19}
                strokeWidth={focused ? 2.4 : 1.85}
                color={tintColor}
              />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: tintColor,
                    fontWeight: focused ? '700' : '600',
                  },
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export const BottomTabNavigator: React.FC = () => {
  const { colors } = useTheme();

  return (
    <View style={styles.swipeContainer}>
      <Tab.Navigator
        backBehavior="history"
        detachInactiveScreens={false}
        tabBar={(props) => <LiquidGlassTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.bg },
          sceneStyleInterpolator: tabSceneInterpolator,
          transitionSpec: {
            animation: 'timing',
            config: {
              duration: 210,
              easing: Easing.out(Easing.cubic),
            },
          },
        }}
      >
        <Tab.Screen name="HomeTab" component={HomeStack} />
        <Tab.Screen name="CoursesTab" component={CoursesStack} />
        <Tab.Screen name="LibraryTab" component={LibraryStack} />
        <Tab.Screen name="ProfileTab" component={ProfileStack} />
      </Tab.Navigator>
    </View>
  );
};

const styles = StyleSheet.create({
  swipeContainer: {
    flex: 1,
  },
  pillOuter: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 62,
    borderRadius: 31,
    borderWidth: 1,
    overflow: 'hidden',
    paddingHorizontal: 6,
    justifyContent: 'center',
    ...(Platform.OS === 'ios'
      ? {
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.22,
          shadowRadius: 18,
        }
      : {}),
  },
  glassLens: {
    position: 'absolute',
    top: 6,
    bottom: 6,
    left: 8,
    borderRadius: 25,
    borderWidth: 1,
    overflow: 'hidden',
  },
  lensSheen: {
    borderRadius: 26,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
    zIndex: 2,
  },
  tabItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
});
