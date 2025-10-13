import { RouterProvider } from 'react-router-dom';

// project imports
import router from 'routes';
import ThemeCustomization from 'themes';

import ScrollTop from 'components/ScrollTop';
import { SurveyProvider } from 'contexts/SurveyContext';

// ==============================|| APP - THEME, ROUTER, LOCAL ||============================== //

export default function App() {
  return (
    <ThemeCustomization>
      <ScrollTop>
        <SurveyProvider>
          <RouterProvider router={router} />
        </SurveyProvider>
      </ScrollTop>
    </ThemeCustomization>
  );
}
