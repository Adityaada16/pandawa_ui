// src/pages/survei/SurveiPageHeader.jsx
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Box from '@mui/material/Box';
import Profile from 'layout/Dashboard/Header/HeaderContent/Profile';

export default function SurveiPageHeader() {
  return (
    <AppBar
      position="fixed"
      color="inherit"
      elevation={0}
      sx={(t) => ({
        left: 0,
        right: 0,
        top: 0,
        width: '100%',
        borderBottom: '1px solid',
        borderBottomColor: 'divider',
        zIndex: t.zIndex.appBar + 1 // di atas konten biasa & drawer
      })}
    >
      <Toolbar sx={{ minHeight: 64, px: { xs: 2, md: 3 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', justifyContent: 'flex-end' }}>
          <Profile />
        </Box>
      </Toolbar>
    </AppBar>
  );
}
