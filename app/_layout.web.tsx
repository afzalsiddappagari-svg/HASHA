import React, { useEffect } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Slot } from 'expo-router';

// Exact vector emblem of HASHA (Blush Rose & Crisp White Stethoscope-Mic Shield)
const HASHA_FAVICON_SVG = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' width='100' height='100'%3E%3Cdefs%3E%3ClinearGradient id='roseGrad' x1='0' y1='0' x2='100' y2='100' gradientUnits='userSpaceOnUse'%3E%3Cstop stop-color='%23D84B78'/%3E%3Cstop offset='1' stop-color='%23BE3863'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='100' height='100' rx='28' fill='url(%23roseGrad)'/%3E%3Cpath d='M 50,82 C 22,62 16,42 25,28 C 32,17 44,20 50,30 C 56,20 68,17 75,28 C 84,42 78,62 50,82 Z' fill='none' stroke='%23FDECF1' stroke-width='3.5' stroke-opacity='0.55' stroke-linecap='round'/%3E%3Cpath d='M 28,34 C 20,44 26,62 50,75 C 74,62 80,44 72,34' fill='none' stroke='%23FFFFFF' stroke-width='4' stroke-linecap='round'/%3E%3Crect x='42' y='26' width='16' height='26' rx='8' fill='%23FFFFFF'/%3E%3Cpath d='M 36,38 C 36,49 42,56 50,56 C 58,56 64,49 64,38' fill='none' stroke='%23FFFFFF' stroke-width='4' stroke-linecap='round'/%3E%3Cpath d='M 50,56 L 50,65' stroke='%23FFFFFF' stroke-width='4' stroke-linecap='round'/%3E%3Cpath d='M 42,65 L 58,65' stroke='%23FFFFFF' stroke-width='4' stroke-linecap='round'/%3E%3Ccircle cx='50' cy='20' r='3' fill='%23FFFFFF'/%3E%3C/svg%3E`;

export default function WebRootLayout() {
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = 'HASHA';

      // Remove existing placeholder / default favicons
      const existingIcons = document.querySelectorAll("link[rel*='icon']");
      existingIcons.forEach((el) => el.remove());

      // Inject crisp SVG vector favicon
      const svgLink = document.createElement('link');
      svgLink.rel = 'icon';
      svgLink.type = 'image/svg+xml';
      svgLink.href = HASHA_FAVICON_SVG;
      document.head.appendChild(svgLink);

      // Inject PNG fallback favicon
      const pngLink = document.createElement('link');
      pngLink.rel = 'alternate icon';
      pngLink.type = 'image/png';
      pngLink.href = '/favicon.png';
      document.head.appendChild(pngLink);

      // Apple touch icon
      const appleLink = document.createElement('link');
      appleLink.rel = 'apple-touch-icon';
      appleLink.href = '/icon-192.png';
      document.head.appendChild(appleLink);
    }
  }, []);

  return (
    <View style={styles.webShell}>
      <Slot />
    </View>
  );
}

const styles = StyleSheet.create({
  webShell: {
    flex: 1,
    minHeight: '100%',
    backgroundColor: '#F8FAFC',
  },
});
