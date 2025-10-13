import { lazy } from 'react';
import Loadable from 'components/Loadable';
import PenggunaWrapper from 'sections/pengguna/PenggunaWrapper';
import { RequireAuth } from './guards';

const PenggunaList = Loadable(lazy(() => import('sections/pengguna/List')));
const PenggunaForm = Loadable(lazy(() => import('sections/pengguna/Form')));
const ImportBulkPetugas = Loadable(lazy(() => import('sections/pengguna/ImportBulk')));

const PenggunaRoutes = {
  path: '/pengguna',
  element: (
    <RequireAuth>
      <PenggunaWrapper />
    </RequireAuth>
  ),
  children: [
    { index: true, element: <PenggunaList /> },
    { path: 'new', element: <PenggunaForm /> },
    { path: ':id/edit', element: <PenggunaForm /> },
    { path: 'import', element: <ImportBulkPetugas /> }
  ]
};

export default PenggunaRoutes;
