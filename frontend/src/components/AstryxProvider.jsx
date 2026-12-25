import React from 'react';
import { Link } from 'react-router-dom';
import { Theme } from '@astryxdesign/core/theme';
import { LinkProvider } from '@astryxdesign/core/Link';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import { useTheme } from '../context/ThemeContext';

// Makes Astryx components follow the app's dark mode toggle and use React Router links.
// Must be rendered inside both ThemeProvider and Router.
const AstryxProvider = ({ children }) => {
  const { darkMode } = useTheme();

  return (
    <Theme theme={neutralTheme} mode={darkMode ? 'dark' : 'light'}>
      <LinkProvider component={Link}>{children}</LinkProvider>
    </Theme>
  );
};

export default AstryxProvider;
