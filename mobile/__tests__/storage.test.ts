const mockAsync: Record<string, string> = {};
const mockSecure: Record<string, string> = {};

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (k: string) => (k in mockAsync ? mockAsync[k] : null)),
    setItem: jest.fn(async (k: string, v: string) => { mockAsync[k] = v; }),
    removeItem: jest.fn(async (k: string) => { delete mockAsync[k]; }),
    multiRemove: jest.fn(async (keys: string[]) => { keys.forEach((k) => delete mockAsync[k]); }),
  },
}), { virtual: true });

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => (k in mockSecure ? mockSecure[k] : null)),
  setItemAsync: jest.fn(async (k: string, v: string) => { mockSecure[k] = v; }),
  deleteItemAsync: jest.fn(async (k: string) => { delete mockSecure[k]; }),
}), { virtual: true });

jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }), { virtual: true });

import { storage } from '../utils/storage';

beforeEach(() => {
  Object.keys(mockAsync).forEach((k) => delete mockAsync[k]);
  Object.keys(mockSecure).forEach((k) => delete mockSecure[k]);
});

describe('token storage', () => {
  it('stores tokens in secure storage, not async storage', async () => {
    await storage.setAuthToken('access-1');
    await storage.setRefreshToken('refresh-1');
    expect(mockSecure.presently_auth_token).toBe('access-1');
    expect(mockSecure.presently_refresh_token).toBe('refresh-1');
    expect(Object.keys(mockAsync)).toHaveLength(0);
    expect(await storage.getAuthToken()).toBe('access-1');
  });

  it('migrates legacy async-storage tokens on first read', async () => {
    mockAsync['@presently_auth_token'] = 'legacy-access';
    expect(await storage.getAuthToken()).toBe('legacy-access');
    expect(mockSecure.presently_auth_token).toBe('legacy-access');
    expect(mockAsync['@presently_auth_token']).toBeUndefined();
  });

  it('clearAll removes secure tokens', async () => {
    await storage.setAuthToken('a');
    await storage.setRefreshToken('r');
    await storage.clearAll();
    expect(await storage.getAuthToken()).toBeNull();
    expect(await storage.getRefreshToken()).toBeNull();
  });
});
