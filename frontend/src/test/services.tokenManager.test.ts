/**
 * Unit tests for the token manager and auth API helper.
 *
 * These tests do NOT hit the network – they verify that the tokenManager
 * correctly reads/writes from localStorage / sessionStorage and that the
 * authApi helper functions compose the right data before calling axios.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// ─── Hoist mocks so they're available inside vi.mock factories ────────────────
const { mockAxiosInstance } = vi.hoisted(() => {
  const instance: any = {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
    defaults: { headers: { common: {} } },
  };
  return { mockAxiosInstance: instance };
});

vi.mock('axios', () => ({
  default: { create: vi.fn(() => mockAxiosInstance) },
}));

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() },
}));

// ─── Import AFTER mocks are registered ────────────────────────────────────────
import { tokenManager } from '../../services/api/client';

// ─────────────────────────────────────────────────────────────────────────────
// tokenManager
// ─────────────────────────────────────────────────────────────────────────────
describe('tokenManager', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('setTokens / getAccessToken', () => {
    beforeEach(() => tokenManager.clearTokens());

    it('keeps the access token in memory only', () => {
      tokenManager.setTokens('access123', true);
      expect(tokenManager.getAccessToken()).toBe('access123');
      expect(JSON.stringify({ ...localStorage })).not.toContain('access123');
      expect(JSON.stringify({ ...sessionStorage })).not.toContain('access123');
    });

    it('records a persistent session hint when rememberMe=true', () => {
      tokenManager.setTokens('a', true);
      expect(localStorage.getItem('presently_session')).toBe('persistent');
      expect(tokenManager.hasSessionHint()).toBe(true);
    });

    it('records a session hint when rememberMe=false', () => {
      tokenManager.setTokens('a', false);
      expect(localStorage.getItem('presently_session')).toBe('session');
    });

    it('ignores legacy localStorage tokens', () => {
      localStorage.setItem('access_token', 'legacy');
      expect(tokenManager.getAccessToken()).toBeNull();
    });

    it('getAccessToken returns null when no token exists', () => {
      expect(tokenManager.getAccessToken()).toBeNull();
    });
  });

  describe('clearTokens', () => {
    it('clears memory, hint and legacy keys', () => {
      tokenManager.setTokens('a', true);
      localStorage.setItem('refresh_token', 'r');
      sessionStorage.setItem('access_token', 'a2');
      tokenManager.clearTokens();
      expect(tokenManager.getAccessToken()).toBeNull();
      expect(tokenManager.hasSessionHint()).toBe(false);
      expect(localStorage.getItem('refresh_token')).toBeNull();
      expect(sessionStorage.getItem('access_token')).toBeNull();
    });
  });

  describe('isAuthenticated helper (via authApi)', () => {
    beforeEach(() => tokenManager.clearTokens());

    it('returns false when no access token or hint', async () => {
      const { authApi } = await import('../../services/api/auth');
      expect(authApi.isAuthenticated()).toBe(false);
    });

    it('returns true when access token exists', async () => {
      tokenManager.setTokens('valid_token', true);
      const { authApi } = await import('../../services/api/auth');
      expect(authApi.isAuthenticated()).toBe(true);
    });

    it('returns true when only the session hint exists', async () => {
      localStorage.setItem('presently_session', 'persistent');
      const { authApi } = await import('../../services/api/auth');
      expect(authApi.isAuthenticated()).toBe(true);
    });
  });

  describe('getRememberMe', () => {
    beforeEach(() => tokenManager.clearTokens());

    it('defaults to true when nothing stored', () => {
      expect(tokenManager.getRememberMe()).toBe(true);
    });

    it('returns false for a session-only login', () => {
      tokenManager.setTokens('a', false);
      expect(tokenManager.getRememberMe()).toBe(false);
    });
  });
});
