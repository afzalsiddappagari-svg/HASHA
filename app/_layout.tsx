import React from 'react';
import { Platform } from 'react-native';
import WebRootLayout from './_layout.web';
import NativeRootLayout from './_layout.native';

export default function RootLayout() {
  if (Platform.OS === 'web') {
    return <WebRootLayout />;
  }
  return <NativeRootLayout />;
}
