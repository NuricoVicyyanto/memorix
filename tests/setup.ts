/* Global test environment shims. */

// React Native exposes `__DEV__` globally at runtime; Jest does not.
(globalThis as { __DEV__?: boolean }).__DEV__ = true;
