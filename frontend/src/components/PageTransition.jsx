import React from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';

// Fades a page in when it is opened. Opacity only: a transform here would break fixed dialogs.
//
// Put it directly around a lazy page, never around <Routes> or above a loading screen. React hides whatever is
// already on screen while a lazy page loads, which would stop this fade halfway and leave the page invisible.
const PageTransition = ({ children }) => {
  const { pathname } = useLocation();
  return (
    <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.22 }}>
      {children}
    </motion.div>
  );
};

export default PageTransition;
