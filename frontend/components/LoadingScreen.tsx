import React from 'react';
import { LogoMark } from './LogoMark';

export const LoadingScreen: React.FC<{ message?: string }> = ({ message = 'Loading' }) => (
  <div role="status" className="logo-loader">
    <LogoMark />
    <p>{message}</p>
  </div>
);

export default LoadingScreen;
