import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';

// Platform Isolation: Web routes must never mount on Native
export default function WebNativeShield() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/(android)/voice');
  }, []);

  return null;
}
