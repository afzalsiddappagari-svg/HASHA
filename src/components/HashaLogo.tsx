import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Rect, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

interface HashaLogoProps {
  size?: number; // emblem size in px: default 44
  showTagline?: boolean;
  textColor?: string;
  variant?: 'horizontal' | 'vertical' | 'icon-only';
}

export const HashaLogo: React.FC<HashaLogoProps> = ({
  size = 44,
  showTagline = true,
  textColor,
  variant = 'horizontal',
}) => {
  const isVertical = variant === 'vertical';
  const isIconOnly = variant === 'icon-only';

  return (
    <View style={[styles.container, isVertical && styles.verticalContainer]}>
      {/* Deep Medical Teal Emblem Container */}
      <View
        style={[
          styles.emblemContainer,
          {
            width: size,
            height: size,
            borderRadius: Math.round(size * 0.28),
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          <Defs>
            <LinearGradient id="tealGrad" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
              <Stop stopColor="#0F766E" />
              <Stop offset="1" stopColor="#115E59" />
            </LinearGradient>
          </Defs>

          {/* Background Rounded Shield */}
          <Rect width="100" height="100" rx="28" fill="url(#tealGrad)" />

          {/* Stethoscope & Heart Caring Curve embracing the center */}
          <Path
            d="M 50,82 C 22,62 16,42 25,28 C 32,17 44,20 50,30 C 56,20 68,17 75,28 C 84,42 78,62 50,82 Z"
            fill="none"
            stroke="#5EEAD4"
            strokeWidth="3.5"
            strokeOpacity="0.45"
            strokeLinecap="round"
          />

          {/* Stethoscope Tube Line */}
          <Path
            d="M 28,34 C 20,44 26,62 50,75 C 74,62 80,44 72,34"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Seamless Microphone Capsule Center */}
          <Rect
            x="42"
            y="26"
            width="16"
            height="26"
            rx="8"
            fill="#FFFFFF"
          />

          {/* Microphone Arc Bracket */}
          <Path
            d="M 36,38 C 36,49 42,56 50,56 C 58,56 64,49 64,38"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Microphone Base Stand */}
          <Path
            d="M 50,56 L 50,65"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <Path
            d="M 42,65 L 58,65"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Small Cross / Pulse Dot */}
          <Circle cx="50" cy="20" r="3" fill="#FDE047" />
        </Svg>
      </View>

      {/* Typography HA + SHA */}
      {!isIconOnly && (
        <View style={[styles.textWrapper, isVertical && styles.verticalTextWrapper]}>
          <View style={styles.titleRow}>
            <Text style={[styles.titleHa, textColor ? { color: textColor } : null]}>
              HA
            </Text>
            <Text style={styles.titleSha}>SHA</Text>
          </View>
          {showTagline && (
            <Text style={styles.subtitle} numberOfLines={1}>
              Health Assistant for Social Health Activists
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  verticalContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
  },
  emblemContainer: {
    overflow: 'hidden',
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  textWrapper: {
    marginLeft: 12,
    justifyContent: 'center',
  },
  verticalTextWrapper: {
    marginLeft: 0,
    marginTop: 10,
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  titleHa: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  titleSha: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F766E',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 1,
    letterSpacing: 0.1,
  },
});
