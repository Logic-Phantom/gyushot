import { createHashRouter, Navigate, RouterProvider } from 'react-router-dom';
import { Button, Screen, ToastProvider } from '../components/ui';
import { CropEditor } from '../features/crop-editor/CropEditor';
import { CustomPresetEditor } from '../features/custom-presets/CustomPresetEditor';
import { MyPresets } from '../features/custom-presets/MyPresets';
import { ExportSettings } from '../features/export-settings/ExportSettings';
import { Home } from '../features/home/Home';
import { Onboarding } from '../features/home/Onboarding';
import { PhotoSelect } from '../features/photo-select/PhotoSelect';
import { PresetList } from '../features/preset-select/PresetList';
import { Recent } from '../features/recent/Recent';
import { Result } from '../features/result/Result';
import { More } from '../features/settings/More';
import { AppStateProvider, useApp } from '../state/AppState';

/** 첫 실행이면 온보딩으로 보낸다(저장소를 읽기 전에는 아무것도 그리지 않음). */
function HomeGate() {
  const { ready, onboarded } = useApp();
  if (!ready) return null;
  return onboarded ? <Home /> : <Navigate to="/welcome" replace />;
}

/** 화면 오류 때 내부 메시지 대신 안내를 보여 준다. */
function CrashScreen() {
  return (
    <Screen>
      <h1>화면을 불러오지 못했어요</h1>
      <p>처음 화면에서 다시 열어 주세요.</p>
      <Button onClick={() => { location.hash = '#/'; location.reload(); }}>처음 화면으로</Button>
    </Screen>
  );
}

// 해시 라우팅: 앱인토스는 dist 정적 파일을 그대로 열기 때문에 서버 경로 재작성에 기대지 않는다(사잇과 같은 방식)
const router = createHashRouter([
  {
    errorElement: <CrashScreen />,
    children: [
      { path: '/', element: <HomeGate /> },
      { path: '/welcome', element: <Onboarding /> },
      { path: '/presets', element: <PresetList /> },
      { path: '/preset/:key', element: <PhotoSelect /> },
      { path: '/edit', element: <CropEditor /> },
      { path: '/export', element: <ExportSettings /> },
      { path: '/result', element: <Result /> },
      { path: '/my', element: <MyPresets /> },
      { path: '/my/new', element: <CustomPresetEditor /> },
      { path: '/my/edit/:id', element: <CustomPresetEditor /> },
      { path: '/recent', element: <Recent /> },
      { path: '/more', element: <More /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

export function App() {
  return (
    <AppStateProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </AppStateProvider>
  );
}
