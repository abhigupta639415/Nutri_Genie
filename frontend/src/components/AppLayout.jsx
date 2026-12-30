import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bot,
  CheckSquare,
  Dumbbell,
  LayoutDashboard,
  LineChart,
  LogOut,
  Moon,
  Scan,
  Sun,
  Utensils,
} from 'lucide-react';
import { AppShell } from '@astryxdesign/core/AppShell';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { TopNav, TopNavHeading } from '@astryxdesign/core/TopNav';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Logo from './Logo';
import { settle } from './motion';

const dailyItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/diet', label: 'Diet plan', icon: Utensils },
  { path: '/workout', label: 'Workouts', icon: Dumbbell },
  { path: '/todos', label: 'Tasks', icon: CheckSquare },
  { path: '/progress', label: 'Progress', icon: LineChart },
];

const toolItems = [
  { path: '/food-analyzer', label: 'Food scan', icon: Scan },
  { path: '/chatbot', label: 'NutriBot', icon: Bot },
];

const ThemeToggle = () => {
  const { darkMode, toggleDarkMode } = useTheme();
  const label = darkMode ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <IconButton
      label={label}
      tooltip={label}
      variant="ghost"
      icon={
        <motion.span
          key={darkMode ? 'dark' : 'light'}
          initial={{ rotate: -70, scale: 0.5 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={settle}
          className="grid place-items-center"
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </motion.span>
      }
      onClick={(event) => toggleDarkMode(event?.currentTarget)}
    />
  );
};

// Signed-in pages get a sidebar (a drawer on phones); the home page and sign-in pages get a top bar.
const AppLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAppPage = Boolean(user) && pathname !== '/';

  const renderItem = ({ path, label, icon: Icon }) => (
    <SideNavItem key={path} label={label} href={path} icon={<Icon size={18} />} isSelected={pathname === path} />
  );

  const sideNav = isAppPage ? (
    <SideNav
      header={<SideNavHeading heading="NutriGenie" headingHref="/dashboard" icon={<Logo />} />}
      footerIcons={
        <>
          <ThemeToggle />
          <IconButton
            label="Log out"
            tooltip="Log out"
            variant="ghost"
            icon={<LogOut size={18} />}
            onClick={() => {
              logout();
              navigate('/');
            }}
          />
        </>
      }
    >
      <SideNavSection title="Every day" isHeaderHidden>
        {dailyItems.map(renderItem)}
      </SideNavSection>
      <SideNavSection title="Ask and scan">{toolItems.map(renderItem)}</SideNavSection>
    </SideNav>
  ) : undefined;

  const topNav = isAppPage ? undefined : (
    <TopNav
      heading={<TopNavHeading heading="NutriGenie" headingHref="/" logo={<Logo />} />}
      endContent={
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <Button label="Open dashboard" variant="primary" href="/dashboard" />
          ) : (
            <>
              <Button label="Log in" variant="ghost" href="/login" />
              <Button label="Sign up" variant="primary" href="/register" />
            </>
          )}
        </div>
      }
    />
  );

  return (
    <AppShell height="auto" variant="wash" sideNav={sideNav} topNav={topNav} mobileNav={isAppPage ? undefined : false}>
      {children}
    </AppShell>
  );
};

export default AppLayout;
