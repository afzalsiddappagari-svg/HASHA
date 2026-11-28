import React, { useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthFormCard } from '../../src/components/AuthFormCard';
import { useHashaStore } from '../../src/store/useHashaStore';

export default function AndroidLoginScreen() {
  const router = useRouter();
  const { isLoggedIn } = useHashaStore();

  useEffect(() => {
    if (isLoggedIn) {
      router.replace('/(android)/voice');
    }
  }, [isLoggedIn]);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <AuthFormCard onSuccess={() => router.replace('/(android)/voice')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
});
