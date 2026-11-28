import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import { useHashaStore } from '../src/store/useHashaStore';
import { HashaLogo } from '../src/components/HashaLogo';

export default function NativeIndexScreen() {
  const { isLoggedIn, isLoaded } = useHashaStore();

  if (!isLoaded) {
    return (
      <View style={styles.splashContainer}>
        <HashaLogo size={64} variant="vertical" showTagline={false} />
        <ActivityIndicator size="large" color="#0F766E" style={{ marginTop: 24 }} />
      </View>
    );
  }

  return <Redirect href={isLoggedIn ? '/(android)/voice' : '/(android)/login'} />;
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
