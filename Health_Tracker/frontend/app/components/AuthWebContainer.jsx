/**
 * Wraps auth content for web: centered, max-width, stable viewport.
 * On native, passes through (flex 1) so layout is unchanged.
 */
import React from 'react';
import { View, ScrollView, Platform } from 'react-native';
import {
  AUTH_CARD_MAX_WIDTH,
  AUTH_PAGE_MAX_WIDTH,
  AUTH_WEB_PADDING,
} from '../constants/authLayout';

const isWeb = Platform.OS === 'web';

export function AuthWebContainer({
  children,
  maxWidth = AUTH_CARD_MAX_WIDTH,
  /** 'page' = AUTH_PAGE_MAX_WIDTH (welcome/role); number or default = form card. */
  scroll = false,
  style,
  contentContainerStyle,
}) {
  if (!isWeb) {
    return <View style={[{ flex: 1 }, style]}>{children}</View>;
  }

  const width = maxWidth === 'page' ? AUTH_PAGE_MAX_WIDTH : maxWidth;
  const inner = (
    <View style={[{ width: '100%', maxWidth: width, alignSelf: 'center' }, contentContainerStyle]}>
      {children}
    </View>
  );

  const wrapper = {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: AUTH_WEB_PADDING,
    paddingVertical: 24,
  };

  if (scroll) {
    return (
      <ScrollView
        style={[{ flex: 1 }, style]}
        contentContainerStyle={[wrapper, { flexGrow: 1 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {inner}
      </ScrollView>
    );
  }

  return (
    <View style={[{ flex: 1, ...wrapper }, style]}>
      {inner}
    </View>
  );
}

export default AuthWebContainer;
