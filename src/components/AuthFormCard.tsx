import React from 'react';
import { VoiceOnboardingCard } from './VoiceOnboardingCard';

interface AuthFormCardProps {
  onSuccess?: () => void;
}

export const AuthFormCard: React.FC<AuthFormCardProps> = ({ onSuccess }) => {
  return <VoiceOnboardingCard onSuccess={onSuccess} />;
};
