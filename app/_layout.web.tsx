import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Slot } from 'expo-router';

export default function WebRootLayout() {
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
