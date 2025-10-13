// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';

// import logo kamu
import bpsLogo from 'assets/images/logo/bps.png';
// ==============================|| AUTH BLUR BACK SVG ||============================== //

export default function AuthBackground() {
  const theme = useTheme();

  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0, // full area
        zIndex: -1,
        display: 'flex',
        alignItems: 'center' // center vertical
      }}
    >
      <img
        src={bpsLogo}
        alt="BPS Logo"
        style={{
          width: '50%',
          height: 'auto',
          opacity: 0.15, // biar samar
          filter: 'blur(2px)'
        }}
      />
    </Box>
  );
}
