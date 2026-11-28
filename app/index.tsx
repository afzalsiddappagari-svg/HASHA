import React from 'react';
import { Platform } from 'react-native';
import WebIndexScreen from './index.web';
import NativeIndexScreen from './index.native';

export default function IndexScreen() {
  if (Platform.OS === 'web') {
    return <WebIndexScreen />;
  }
  return <NativeIndexScreen />;
}
