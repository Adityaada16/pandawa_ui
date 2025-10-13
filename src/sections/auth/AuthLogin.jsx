import PropTypes from 'prop-types';
import React from 'react';
import { useNavigate } from 'react-router-dom';

// material-ui
import Button from '@mui/material/Button';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';

// third-party
import * as Yup from 'yup';
import { Formik } from 'formik';

// project imports
import IconButton from 'components/@extended/IconButton';
import AnimateButton from 'components/@extended/AnimateButton';

// assets
import EyeOutlined from '@ant-design/icons/EyeOutlined';
import EyeInvisibleOutlined from '@ant-design/icons/EyeInvisibleOutlined';

// api client
import api from '../../api/api';

// ============================|| JWT - LOGIN (API) ||============================ //

export default function AuthLogin({ isDemo = false }) {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = React.useState(false);
  const [serverError, setServerError] = React.useState('');

  const handleClickShowPassword = () => setShowPassword((p) => !p);
  const handleMouseDownPassword = (e) => e.preventDefault();

  return (
    <Formik
      initialValues={{
        email: isDemo ? 'info@codedthemes.com' : '',
        password: isDemo ? '123456' : '',
        submit: null
      }}
      validationSchema={Yup.object().shape({
        email: Yup.string().email('Must be a valid email').required('Email is required'),
        password: Yup.string().required('Password is required')
      })}
      onSubmit={async (values, { setSubmitting }) => {
        setServerError('');
        try {
          // panggil API Laravel
          const res = await api.post('/login', {
            email: values.email,
            password: values.password
          });

          // ambil token dari response
          const token = res?.data?.access_token || res?.access_token || res?.data?.token;

          if (!token) throw new Error('Token tidak ditemukan pada response.');

          // simpan token
          localStorage.setItem('access_token', token);

          // redirect ke survei
          navigate('/survei', { replace: true });
        } catch (err) {
          // tangani error umum/validasi/unauthorized
          const msg =
            err?.response?.data?.message ||
            (err?.response?.status === 401 ? 'Email atau password salah.' : '') ||
            err?.message ||
            'Login gagal. Coba lagi.';
          setServerError(msg);
        } finally {
          setSubmitting(false);
        }
      }}
    >
      {({ errors, handleBlur, handleChange, touched, values, handleSubmit, isSubmitting }) => (
        <form noValidate onSubmit={handleSubmit}>
          <Stack spacing={2}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Stack sx={{ gap: 1 }}>
              <InputLabel htmlFor="email-login">Email Address</InputLabel>
              <OutlinedInput
                id="email-login"
                type="email"
                value={values.email}
                name="email"
                onBlur={handleBlur}
                onChange={handleChange}
                placeholder="Enter email address"
                fullWidth
                error={Boolean(touched.email && errors.email)}
              />
              {touched.email && errors.email && <FormHelperText error>{errors.email}</FormHelperText>}
            </Stack>

            <Stack sx={{ gap: 1 }}>
              <InputLabel htmlFor="password-login">Password</InputLabel>
              <OutlinedInput
                id="password-login"
                type={showPassword ? 'text' : 'password'}
                value={values.password}
                name="password"
                onBlur={handleBlur}
                onChange={handleChange}
                fullWidth
                error={Boolean(touched.password && errors.password)}
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="toggle password visibility"
                      onClick={handleClickShowPassword}
                      onMouseDown={handleMouseDownPassword}
                      edge="end"
                      color="secondary"
                    >
                      {showPassword ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                    </IconButton>
                  </InputAdornment>
                }
                placeholder="Enter password"
              />
              {touched.password && errors.password && <FormHelperText error>{errors.password}</FormHelperText>}
            </Stack>

            <AnimateButton>
              <Button fullWidth size="large" variant="contained" color="primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Signing in...' : 'Login'}
              </Button>
            </AnimateButton>
          </Stack>
        </form>
      )}
    </Formik>
  );
}

AuthLogin.propTypes = { isDemo: PropTypes.bool };
