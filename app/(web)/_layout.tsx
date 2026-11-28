import React from 'react';
import { Platform } from 'react-native';
import WebLayout from './_layout.web';
import NativeShieldLayout from './_layout.native';

export default function WebGroupRootLayout() {
  if (Platform.OS === 'web') {
    return <WebLayout />;
  }
  return <NativeShieldLayout />;
}
