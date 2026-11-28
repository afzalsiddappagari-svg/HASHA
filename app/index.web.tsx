import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import { useHashaStore } from '../src/store/useHashaStore';
import { HashaLogo } from '../src/components/HashaLogo';

export default function WebIndexScreen() {
  const { isLoggedIn, isLoaded } = useHashaStore();

  if (!isLoaded) {
    return (
      <View style={styles.container}>
        <HashaLogo size={64} variant="vertical" showTagline={true} />
        <ActivityIndicator size="large" color="#0F766E" style={{ marginTop: 24 }} />
      </View>
    );
  }

  return <Redirect href={isLoggedIn ? '/web-workspace' : '/web-login'} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: '100vh' as any,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
