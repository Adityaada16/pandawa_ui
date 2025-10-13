import { lazy } from 'react';
import { Navigate } from 'react-router-dom';
import Loadable from 'components/Loadable';
import DashboardLayout from 'layout/Dashboard';
import { RequireAuth } from './guards';
import { useSurvey } from 'contexts/SurveyContext';

function RequireSurvey({ children }) {
  const { selectedSurvey } = useSurvey();
  if (!selectedSurvey) return <Navigate to="/survei" replace />;
  return children;
}

const DashboardDefault = Loadable(lazy(() => import('pages/dashboard/default')));
const PetugasList = Loadable(lazy(() => import('pages/petugas/List')));
const PetugasForm = Loadable(lazy(() => import('pages/petugas/Form')));
const ImportBulkPetugas = Loadable(lazy(() => import('pages/petugas/ImportBulk')));
const BlokSensusList = Loadable(lazy(() => import('pages/blok-sensus/List')));
const BlokSensusForm = Loadable(lazy(() => import('pages/blok-sensus/Form')));
const ImportBulkBlokSensus = Loadable(lazy(() => import('pages/blok-sensus/ImportBulk')));
const RumahTanggaList = Loadable(lazy(() => import('pages/rumah-tangga/List')));
const RumahTanggaForm = Loadable(lazy(() => import('pages/rumah-tangga/Form')));
const ImportBulkRumahTangga = Loadable(lazy(() => import('pages/rumah-tangga/ImportBulk')));
const PclLapanganList = Loadable(lazy(() => import('pages/petugas-lapangan/ListPcl')));
const PclLapanganListMap = Loadable(lazy(() => import('pages/petugas-lapangan/AllPclMap')));
const PmlLapanganList = Loadable(lazy(() => import('pages/petugas-lapangan/ListPml')));
const PmlLapanganListMap = Loadable(lazy(() => import('pages/petugas-lapangan/AllPmlMap')));
const RiwayatPclLapanganList = Loadable(lazy(() => import('pages/riwayat-petugas/ListPcl')));
const RiwayatPclLapanganListMap = Loadable(lazy(() => import('pages/riwayat-petugas/AllPclMap')));
const RiwayatPmlLapanganList = Loadable(lazy(() => import('pages/riwayat-petugas/ListPml')));
const RiwayatPmlLapanganListMap = Loadable(lazy(() => import('pages/riwayat-petugas/AllPmlMap')));

const MainRoutes = {
  path: '/',
  element: (
    <RequireAuth>
      <DashboardLayout />
    </RequireAuth>
  ),
  children: [
    { index: true, element: <Navigate to="/survei" replace /> },

    {
      path: 'dashboard/default',
      element: (
        <RequireSurvey>
          <DashboardDefault />
        </RequireSurvey>
      )
    },

    {
      path: 'petugas',
      element: (
        <RequireSurvey>
          <PetugasList />
        </RequireSurvey>
      )
    },
    {
      path: 'petugas/new',
      element: (
        <RequireSurvey>
          <PetugasForm />
        </RequireSurvey>
      )
    },
    {
      path: 'petugas/:id/edit',
      element: (
        <RequireSurvey>
          <PetugasForm />
        </RequireSurvey>
      )
    },
    {
      path: 'petugas/import',
      element: (
        <RequireSurvey>
          <ImportBulkPetugas />
        </RequireSurvey>
      )
    },

    {
      path: 'bs',
      element: (
        <RequireSurvey>
          <BlokSensusList />
        </RequireSurvey>
      )
    },
    {
      path: 'bs/new',
      element: (
        <RequireSurvey>
          <BlokSensusForm />
        </RequireSurvey>
      )
    },
    {
      path: 'bs/:id/edit',
      element: (
        <RequireSurvey>
          <BlokSensusForm />
        </RequireSurvey>
      )
    },
    {
      path: 'bs/import',
      element: (
        <RequireSurvey>
          <ImportBulkBlokSensus />
        </RequireSurvey>
      )
    },

    {
      path: 'rt',
      element: (
        <RequireSurvey>
          <RumahTanggaList />
        </RequireSurvey>
      )
    },
    {
      path: 'rt/new',
      element: (
        <RequireSurvey>
          <RumahTanggaForm />
        </RequireSurvey>
      )
    },
    {
      path: 'rt/:id/edit',
      element: (
        <RequireSurvey>
          <RumahTanggaForm />
        </RequireSurvey>
      )
    },
    {
      path: 'rt/import',
      element: (
        <RequireSurvey>
          <ImportBulkRumahTangga />
        </RequireSurvey>
      )
    },

    {
      path: 'lapangan/pcl',
      element: (
        <RequireSurvey>
          <PclLapanganList />
        </RequireSurvey>
      )
    },
    {
      path: 'lapangan/pcl/peta',
      element: (
        <RequireSurvey>
          <PclLapanganListMap />
        </RequireSurvey>
      )
    },
    {
      path: 'lapangan/pml',
      element: (
        <RequireSurvey>
          <PmlLapanganList />
        </RequireSurvey>
      )
    },
    {
      path: 'lapangan/pml/peta',
      element: (
        <RequireSurvey>
          <PmlLapanganListMap />
        </RequireSurvey>
      )
    },
    {
      path: 'riwayat/pcl',
      element: (
        <RequireSurvey>
          <RiwayatPclLapanganList />
        </RequireSurvey>
      )
    },
    {
      path: 'riwayat/pcl/peta',
      element: (
        <RequireSurvey>
          <RiwayatPclLapanganListMap />
        </RequireSurvey>
      )
    },
    {
      path: 'riwayat/pml',
      element: (
        <RequireSurvey>
          <RiwayatPmlLapanganList />
        </RequireSurvey>
      )
    },
    {
      path: 'riwayat/pml/peta',
      element: (
        <RequireSurvey>
          <RiwayatPmlLapanganListMap />
        </RequireSurvey>
      )
    }
  ]
};

export default MainRoutes;
