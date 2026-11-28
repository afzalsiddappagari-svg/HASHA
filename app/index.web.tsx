import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useHashaStore } from '../src/store/useHashaStore';
import { HashaLogo } from '../src/components/HashaLogo';

export default function WebIndexScreen() {
  const router = useRouter();
  const { isLoggedIn, isLoaded } = useHashaStore();

  useEffect(() => {
    if (!isLoaded) return;

    if (isLoggedIn) {
      router.replace('/web-workspace');
    } else {
      router.replace('/web-login');
    }
  }, [isLoaded, isLoggedIn]);

  return (
    <View style={styles.container}>
      <HashaLogo size={64} variant="vertical" showTagline={true} />
      <ActivityIndicator size="large" color="#0F766E" style={{ marginTop: 24 }} />
    </View>
  );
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
