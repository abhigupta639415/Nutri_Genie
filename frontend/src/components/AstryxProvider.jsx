import React from 'react';
import { Link } from 'react-router-dom';
import { Theme } from '@astryxdesign/core/theme';
import { LinkProvider } from '@astryxdesign/core/Link';
import { useTheme } from '../context/ThemeContext';
import { nutrigenieTheme } from '../theme/built/nutrigenie';

// Makes Astryx components follow the app's dark mode toggle and use React Router links.
// Must be rendered inside both ThemeProvider and Router.
const AstryxProvider = ({ children }) => {
  const { darkMode } = useTheme();

  return (
    <Theme theme={nutrigenieTheme} mode={darkMode ? 'dark' : 'light'}>
      <LinkProvider component={Link}>{children}</LinkProvider>
    </Theme>
  );
};

export default AstryxProvider;
