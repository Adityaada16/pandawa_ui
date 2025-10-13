import { lazy } from 'react';
import Loadable from 'components/Loadable';
import SurveiWrapper from 'sections/survei/SurveiWrapper';
import { RequireAuth } from './guards';

const SurveiList = Loadable(lazy(() => import('sections/survei/List')));
const SurveiForm = Loadable(lazy(() => import('sections/survei/Form')));

const SurveiRoutes = {
  path: '/survei',
  element: (
    <RequireAuth>
      <SurveiWrapper />
    </RequireAuth>
  ),
  children: [
    { index: true, element: <SurveiList /> },
    { path: 'new', element: <SurveiForm /> },
    { path: ':id/edit', element: <SurveiForm /> }
  ]
};

export default SurveiRoutes;
