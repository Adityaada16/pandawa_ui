// src/sections/survei/SurveiWrapper.jsx
import PropTypes from 'prop-types';
import Box from '@mui/material/Box';
import { Outlet } from 'react-router-dom';

// assets
import SurveiBackground from './SurveiBackground';

export default function SurveiWrapper({ children }) {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
        display: 'grid',
        placeItems: 'start center',
        pt: { xs: 4, md: 8 },
        pb: { xs: 6, md: 10 }
      }}
    >
      <Box sx={{ width: '100%', maxWidth: 1200, px: { xs: 2, md: 3 } }}>
        {/* Jika dipakai sebagai layout route dengan children, render Outlet */}
        <Outlet />
        {/* Jika kamu pernah pakai sebagai wrapper biasa dengan children, tetap aman */}
        {children}
      </Box>
    </Box>
  );
}
SurveiWrapper.propTypes = { children: PropTypes.node };
