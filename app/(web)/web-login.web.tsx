import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthFormCard } from '../../src/components/AuthFormCard';
import { useHashaStore } from '../../src/store/useHashaStore';

export default function WebLoginScreen() {
  const router = useRouter();
  const { isLoggedIn } = useHashaStore();

  useEffect(() => {
    if (isLoggedIn) {
      router.replace('/web-workspace');
    }
  }, [isLoggedIn]);

  return (
    <View style={styles.container}>
      <AuthFormCard onSuccess={() => router.replace('/web-workspace')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: '80vh' as any,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
  },
});
