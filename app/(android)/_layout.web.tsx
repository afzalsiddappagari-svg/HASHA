import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';

// Platform Isolation: Android routes must never mount on Web
export default function AndroidWebShield() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/web-workspace');
  }, []);

  return null;
}
