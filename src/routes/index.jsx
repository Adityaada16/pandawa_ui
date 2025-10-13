import { createBrowserRouter } from 'react-router-dom';
import LoginRoutes from './LoginRoutes';
import SurveiRoutes from './SurveiRoutes';
import MainRoutes from './MainRoutes';
import PenggunaRoutes from './PenggunaRoutes';

const router = createBrowserRouter([LoginRoutes, SurveiRoutes, PenggunaRoutes, MainRoutes], {
  basename: import.meta.env.VITE_APP_BASE_NAME
});

export default router;
