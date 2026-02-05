/**
 * Shared layout constants for auth flows (welcome, login, registration).
 * Used to keep UI stable and web-friendly: centered, max-width, consistent sizing.
 */
import { Platform } from 'react-native';

export const isWeb = Platform.OS === 'web';

/** Max width for form cards (login, forgot, reset, profile choice). */
export const AUTH_CARD_MAX_WIDTH = 420;

/** Max width for welcome / role-selection content (header + card). */
export const AUTH_PAGE_MAX_WIDTH = 520;

/** Header height on web (gradient logo area). Mobile uses 220 + insets. */
export const WEB_HEADER_HEIGHT = 160;

/** Horizontal padding for auth pages on web. */
export const AUTH_WEB_PADDING = 24;

/** Min height for auth page wrapper on web (full viewport). */
export const AUTH_WEB_MIN_HEIGHT = '100vh';

/** Max width for home / dashboard content on web. */
export const HOME_PAGE_MAX_WIDTH = 720;
