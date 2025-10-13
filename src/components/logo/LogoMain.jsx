// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

// ==============================|| LOGO (ICON + TEXT) ||============================== //

export default function LogoMain({ size = 32, withText = true, text = 'PANDAWA', ...props }) {
  const theme = useTheme();

  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }} {...props}>
      {/* ICON */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="8800 13000 3000 3300"
        width={size}
        height={size}
        aria-hidden="true"
        focusable="false"
      >
        {/* hijau */}
        <path
          fill="#75B547"
          d="M9514 15963h422c30 0 60-24 67-54l171-719h574c29 0 60-25 67-54l180-758c7-29-12-53-41-53h-422c-30 0-60 24-67 53l-171 720h-574c-30 0-60 25-67 54l-180 757c-7 30 12 54 41 54z"
        />
        {/* oranye */}
        <path
          fill="#E18939"
          d="M10996 15018h421c30 0 60-24 67-54l181-757c7-29-12-54-42-54h-574l122-514c442 57 768 247 829 475 102 384-106 614-447 896 445-295 713-603 584-996-80-247-451-441-931-481 50-77 156-138 266-153h-714c-30 0-60 24-67 54l-29 120c-130 21-263 52-395 97-249 84-471 179-662 296 180-79 357-146 539-206 169-55 337-89 499-107l-133 557c-7 29 12 54 42 54h574l-171 719c-7 30 11 54 41 54z"
        />
        {/* biru */}
        <path
          fill="#2D95C9"
          d="M9921 13380h-421c-30 0-60 24-67 54l-180 757c-8 29 11 54 41 54h101c-371 276-607 566-558 910 32 232 305 406 705 467l30-128c-324-79-531-246-547-449-27-331 148-557 424-800h419l-139 586c-38 93-158 170-284 187h715c29 0 59-24 66-54l181-757c7-29-12-54-42-54h-574l75-313c-87 33-174 69-261 107 84-52 174-99 269-143l88-370c7-30-11-54-41-54zm147 2256c218-17 454-62 696-141 407-132 773-324 1059-540-265 173-576 326-911 437-293 98-573 145-822 152l-22 92z"
        />
      </svg>

      {/* TEXT */}
      {withText && (
        <Typography
          component="span"
          sx={{
            fontWeight: 800,
            letterSpacing: 1,
            lineHeight: 1,
            fontSize: Math.max(12, Math.round(size * 0.62)),
            color: theme.palette.text.primary
          }}
        >
          {text}
        </Typography>
      )}
    </Box>
  );
}
