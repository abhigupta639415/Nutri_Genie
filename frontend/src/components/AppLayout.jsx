import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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

const Logo = () => (
  <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
    <circle cx="16" cy="16" r="16" fill="#F5BE2E" />
    <circle cx="16" cy="16" r="12.5" fill="none" stroke="#10241B" strokeWidth="1.5" />
    <circle cx="11.5" cy="12" r="3.6" fill="#14593B" />
    <circle cx="20" cy="13.5" r="4.6" fill="#A81E57" />
    <circle cx="14" cy="21" r="4" fill="#10241B" />
  </svg>
);

const ThemeToggle = () => {
  const { darkMode, toggleDarkMode } = useTheme();
  const label = darkMode ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <IconButton
      label={label}
      tooltip={label}
      variant="ghost"
      icon={darkMode ? <Sun size={18} /> : <Moon size={18} />}
      onClick={toggleDarkMode}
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
