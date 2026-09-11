import { Route, Routes } from 'react-router-dom';
import { AppLayout } from '../components/templates/AppLayout';
import { DashboardPage } from '../pages/DashboardPage';
import { FarmDetailPage } from '../pages/FarmDetailPage';
import { FarmFormPage } from '../pages/FarmFormPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ProducerDetailPage } from '../pages/ProducerDetailPage';
import { ProducerFormPage } from '../pages/ProducerFormPage';
import { ProducerListPage } from '../pages/ProducerListPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="producers" element={<ProducerListPage />} />
        <Route path="producers/new" element={<ProducerFormPage />} />
        <Route path="producers/:producerId" element={<ProducerDetailPage />} />
        <Route path="producers/:producerId/edit" element={<ProducerFormPage />} />
        <Route
          path="producers/:producerId/farms/new"
          element={<FarmFormPage />}
        />
        <Route path="farms/:farmId" element={<FarmDetailPage />} />
        <Route path="farms/:farmId/edit" element={<FarmFormPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
