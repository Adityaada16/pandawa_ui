import PropTypes from 'prop-types';
import { useRef, useState, useEffect } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import ButtonBase from '@mui/material/ButtonBase';
import CardContent from '@mui/material/CardContent';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

// project imports
import ProfileTab from './ProfileTab';
import Avatar from 'components/@extended/Avatar';
import MainCard from 'components/MainCard';
import Transitions from 'components/@extended/Transitions';
import IconButton from 'components/@extended/IconButton';

// assets
import LogoutOutlined from '@ant-design/icons/LogoutOutlined';
import UserOutlined from '@ant-design/icons/UserOutlined';
import avatar1 from 'assets/images/users/avatar-1.png';

// api
import api from '../../../../../api/api';
import rolesAPI from '../../../../../api/role'; // <-- ambil daftar role dari API

// helper
const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('');

// normalizer roles API → map { id -> name }
const normalizeRolesToMap = (raw) => {
  const arr = Array.isArray(raw) ? raw : raw?.data || raw?.items || [];
  const roles = (arr || [])
    .map((r) => ({
      id: Number(r.id_role ?? r.role_id ?? r.id ?? r.value ?? r.key),
      name: r.name ?? r.nama ?? r.label ?? r.title ?? ''
    }))
    .filter((r) => r.id && r.name);
  return roles.reduce((acc, r) => {
    acc[r.id] = r.name;
    return acc;
  }, {});
};

// role_id dari berbagai bentuk user
const extractRoleIdFromUser = (userRaw) => {
  const u = userRaw?.data ?? userRaw;
  return Number(u?.role_id ?? u?.id_role ?? u?.role?.id ?? u?.user?.role_id ?? u?.user?.id_role ?? u?.user?.role?.id ?? 0);
};

// ==============================|| HEADER CONTENT - PROFILE ||============================== //

export default function Profile() {
  const theme = useTheme();

  const anchorRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(0);

  // user login
  const [authUser, setAuthUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(false);

  // roles map dari API
  const [roleMap, setRoleMap] = useState({});
  const [loadingRoles, setLoadingRoles] = useState(false);

  // fetch user
  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoadingUser(true);
      try {
        const res = await api.get('/user');
        const data = res?.data ?? res;
        if (mounted) setAuthUser(data);
      } catch (e) {
        console.error('Fetch /user error:', e);
      } finally {
        if (mounted) setLoadingUser(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // fetch roles untuk memetakan id → name (kalau user tidak punya role_name)
  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoadingRoles(true);
      try {
        const res = await rolesAPI.list();
        const map = normalizeRolesToMap(res);
        if (mounted) setRoleMap(map);
      } catch (e) {
        console.error('Fetch roles error:', e);
      } finally {
        if (mounted) setLoadingRoles(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleToggle = () => setOpen((p) => !p);
  const handleClose = (event) => {
    if (anchorRef.current && anchorRef.current.contains(event.target)) return;
    setOpen(false);
  };
  const handleChange = (_e, newValue) => setValue(newValue);

  const handleLogoutClick = async () => {
    try {
      await api.post('/logout');
    } catch (e) {
      console.warn('Logout API error:', e?.message);
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('selected_survey');
      localStorage.removeItem('activeSurveiId');
      window.location.href = '/login';
    }
  };

  // tentukan nama role final:
  const roleName = (() => {
    if (!authUser) return '';
    // 1) jika backend sudah kirim string (role_name/role)
    const raw = authUser.role_name ?? (typeof authUser.role === 'string' ? authUser.role : null);
    if (typeof raw === 'string' && raw.trim()) return raw;

    // 2) kalau tidak ada, map dari id role via rolesAPI
    const rid =
      authUser.role_id ??
      authUser.id_role ??
      authUser?.role?.id ??
      authUser?.user?.role_id ??
      authUser?.user?.id_role ??
      authUser?.user?.role?.id;

    const asNum = Number(rid || 0);
    return roleMap[asNum] || (asNum ? `Role ${asNum}` : '');
  })();

  return (
    <Box sx={{ flexShrink: 0, ml: 0.75 }}>
      {/* avatar button */}
      <ButtonBase
        sx={(theme) => ({
          p: 0.25,
          bgcolor: open ? 'grey.100' : 'transparent',
          borderRadius: 1,
          '&:hover': { bgcolor: 'secondary.lighter' },
          '&:focus-visible': { outline: `2px solid ${theme.palette.secondary.dark}`, outlineOffset: 2 },
          ...theme.applyStyles('dark', {
            bgcolor: open ? 'background.default' : 'transparent',
            '&:hover': { bgcolor: 'secondary.light' }
          })
        })}
        aria-label="open profile"
        ref={anchorRef}
        aria-controls={open ? 'profile-grow' : undefined}
        aria-haspopup="true"
        onClick={handleToggle}
      >
        <Stack direction="row" sx={{ gap: 1.25, alignItems: 'center', p: 0.5 }}>
          <Avatar alt="profile user" src={avatar1} size="sm">
            {!avatar1 && getInitials(authUser?.nama || authUser?.name || 'U')}
          </Avatar>
          <Typography variant="subtitle1" sx={{ textTransform: 'capitalize' }}>
            {loadingUser ? 'Loading...' : authUser?.nama || authUser?.name || 'Guest'}
          </Typography>
        </Stack>
      </ButtonBase>

      {/* popper card */}
      <Popper
        placement="bottom-end"
        open={open}
        anchorEl={anchorRef.current}
        role={undefined}
        transition
        disablePortal
        popperOptions={{ modifiers: [{ name: 'offset', options: { offset: [0, 9] } }] }}
      >
        {({ TransitionProps }) => (
          <Transitions type="grow" position="top-right" in={open} {...TransitionProps}>
            <Paper
              sx={(theme) => ({
                boxShadow: theme.customShadows.z1,
                width: 290,
                minWidth: 240,
                maxWidth: { xs: 250, md: 290 }
              })}
            >
              <ClickAwayListener onClickAway={handleClose}>
                <MainCard elevation={0} border={false} content={false}>
                  <CardContent sx={{ px: 2.5, pt: 3 }}>
                    <Grid container justifyContent="space-between" alignItems="center">
                      <Grid>
                        <Stack direction="row" sx={{ gap: 1.25, alignItems: 'center' }}>
                          <Avatar alt="profile user" src={avatar1} sx={{ width: 32, height: 32 }}>
                            {!avatar1 && getInitials(authUser?.nama || authUser?.name || 'U')}
                          </Avatar>
                          <Stack>
                            <Typography variant="h6">{loadingUser ? 'Loading...' : authUser?.nama || authUser?.name || 'Guest'}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              {loadingRoles ? 'Memuat role…' : roleName || '—'}
                            </Typography>
                          </Stack>
                        </Stack>
                      </Grid>
                      <Grid>
                        <Tooltip title="Logout">
                          <IconButton size="large" sx={{ color: 'text.primary' }} onClick={handleLogoutClick}>
                            <LogoutOutlined />
                          </IconButton>
                        </Tooltip>
                      </Grid>
                    </Grid>
                  </CardContent>

                  {/* hanya tab Profile */}
                  <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                    <Tabs variant="fullWidth" value={value} onChange={handleChange} aria-label="profile tabs">
                      <Tab
                        sx={{
                          display: 'flex',
                          flexDirection: 'row',
                          justifyContent: 'center',
                          alignItems: 'center',
                          textTransform: 'capitalize',
                          gap: 1.25,
                          '& .MuiTab-icon': { marginBottom: 0 }
                        }}
                        icon={<UserOutlined />}
                        label="Profile"
                        id="profile-tab-0"
                        aria-controls="profile-tabpanel-0"
                      />
                    </Tabs>
                  </Box>
                  <div role="tabpanel" hidden={value !== 0} id="profile-tabpanel-0" aria-labelledby="profile-tab-0">
                    {value === 0 && <ProfileTab />}
                  </div>
                </MainCard>
              </ClickAwayListener>
            </Paper>
          </Transitions>
        )}
      </Popper>
    </Box>
  );
}
