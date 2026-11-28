import React from 'react';
import { Platform } from 'react-native';
import AndroidNativeLayout from './_layout.native';
import AndroidWebLayout from './_layout.web';

export default function AndroidGroupRootLayout() {
  if (Platform.OS === 'web') {
    return <AndroidWebLayout />;
  }
  return <AndroidNativeLayout />;
}
