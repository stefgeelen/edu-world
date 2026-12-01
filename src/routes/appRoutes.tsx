import React, { lazy, Suspense } from 'react';
import { Navigate, Route, useLocation } from 'react-router-dom';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Layout } from '@/components/Layout';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { APP_PATHS } from '@/routes/paths';

const AppStart = lazy(() => import('@/screens/AppStart').then(m => ({ default: m.AppStart })));
const ChooseBuddy = lazy(() => import('@/screens/ChooseBuddy').then(m => ({ default: m.ChooseBuddy })));
const WhoIsPlaying = lazy(() => import('@/screens/WhoIsPlaying').then(m => ({ default: m.WhoIsPlaying })));
const AddChild = lazy(() => import('@/screens/AddChild').then(m => ({ default: m.AddChild })));
const Exercise = lazy(() => import('@/screens/Exercise').then(m => ({ default: m.Exercise })));
const ExerciseNumberBond = lazy(() => import('@/screens/ExerciseNumberBond').then(m => ({ default: m.ExerciseNumberBond })));
const ExerciseLanguage = lazy(() => import('@/screens/ExerciseLanguage').then(m => ({ default: m.ExerciseLanguage })));
const ExerciseDotCount = lazy(() => import('@/screens/ExerciseDotCount').then(m => ({ default: m.ExerciseDotCount })));
const ExerciseWriteNumber = lazy(() => import('@/screens/ExerciseWriteNumber').then(m => ({ default: m.ExerciseWriteNumber })));
const ExerciseNumberLine = lazy(() => import('@/screens/ExerciseNumberLine').then(m => ({ default: m.ExerciseNumberLine })));
const ExerciseComparison = lazy(() => import('@/screens/ExerciseComparison').then(m => ({ default: m.ExerciseComparison })));
const ExerciseCompareObjects = lazy(() => import('@/screens/ExerciseCompareObjects').then(m => ({ default: m.ExerciseCompareObjects })));
const ExerciseWriteDigit = lazy(() => import('@/screens/ExerciseWriteDigit').then(m => ({ default: m.ExerciseWriteDigit })));
const ExerciseMoney = lazy(() => import('@/screens/ExerciseMoney').then(m => ({ default: m.ExerciseMoney })));
const ExerciseClock = lazy(() => import('@/screens/ExerciseClock').then(m => ({ default: m.ExerciseClock })));
const ExerciseSentenceDoctor = lazy(() => import('@/screens/ExerciseSentenceDoctor').then(m => ({ default: m.ExerciseSentenceDoctor })));
const ExerciseSplitBox = lazy(() => import('@/screens/ExerciseSplitBox').then(m => ({ default: m.ExerciseSplitBox })));
const ExerciseSubtractBox = lazy(() => import('@/screens/ExerciseSubtractBox').then(m => ({ default: m.ExerciseSubtractBox })));
const ExerciseSoundHouse = lazy(() => import('@/screens/ExerciseSoundHouse').then(m => ({ default: m.ExerciseSoundHouse })));
const ExercisePictureWord = lazy(() => import('@/screens/ExercisePictureWord').then(m => ({ default: m.ExercisePictureWord })));
const ExerciseWordMaker = lazy(() => import('@/screens/ExerciseWordMaker').then(m => ({ default: m.ExerciseWordMaker })));
const ExerciseHowMany = lazy(() => import('@/screens/ExerciseHowMany').then(m => ({ default: m.ExerciseHowMany })));
const ExerciseMoreLess = lazy(() => import('@/screens/ExerciseMoreLess').then(m => ({ default: m.ExerciseMoreLess })));
const ExerciseNumberMatch = lazy(() => import('@/screens/ExerciseNumberMatch').then(m => ({ default: m.ExerciseNumberMatch })));
const ExerciseRhyme = lazy(() => import('@/screens/ExerciseRhyme').then(m => ({ default: m.ExerciseRhyme })));
const ExerciseFirstSound = lazy(() => import('@/screens/ExerciseFirstSound').then(m => ({ default: m.ExerciseFirstSound })));
const ExerciseBlend = lazy(() => import('@/screens/ExerciseBlend').then(m => ({ default: m.ExerciseBlend })));
const ExerciseWriteLetter = lazy(() => import('@/screens/ExerciseWriteLetter').then(m => ({ default: m.ExerciseWriteLetter })));
const ExerciseSumSplit = lazy(() => import('@/screens/ExerciseSumSplit').then(m => ({ default: m.ExerciseSumSplit })));
const ExerciseEvenOdd = lazy(() => import('@/screens/ExerciseEvenOdd').then(m => ({ default: m.ExerciseEvenOdd })));
const ExerciseGeometryTerms = lazy(() => import('@/screens/ExerciseGeometryTerms').then(m => ({ default: m.ExerciseGeometryTerms })));
const ExerciseNearFar = lazy(() => import('@/screens/ExerciseNearFar').then(m => ({ default: m.ExerciseNearFar })));
const ExerciseViewpoint = lazy(() => import('@/screens/ExerciseViewpoint').then(m => ({ default: m.ExerciseViewpoint })));
const ExerciseHalfDouble = lazy(() => import('@/screens/ExerciseHalfDouble').then(m => ({ default: m.ExerciseHalfDouble })));
const ExerciseNumberSense = lazy(() => import('@/screens/ExerciseNumberSense').then(m => ({ default: m.ExerciseNumberSense })));
const ExerciseTimesTables = lazy(() => import('@/screens/ExerciseTimesTables').then(m => ({ default: m.ExerciseTimesTables })));
const Dashboard = lazy(() => import('@/screens/Dashboard').then(m => ({ default: m.Dashboard })));
const BuddyRoom = lazy(() => import('@/screens/BuddyRoom').then(m => ({ default: m.BuddyRoom })));
const BuddyShop = lazy(() => import('@/screens/BuddyShop').then(m => ({ default: m.BuddyShop })));
const Practice = lazy(() => import('@/screens/Practice').then(m => ({ default: m.Practice })));
const BadgeOverview = lazy(() => import('@/screens/BadgeOverview').then(m => ({ default: m.BadgeOverview })));
const BadgeDetail = lazy(() => import('@/screens/BadgeDetail').then(m => ({ default: m.BadgeDetail })));

const S = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<LoadingSpinner />}>{children}</Suspense>
);
// Onboarding screens are dark (night sky), so their fallback is too.
const DarkS = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<LoadingSpinner tone="dark" />}>{children}</Suspense>
);

/** Keeps `?cat=` so an old "buy food" link still opens the food tab. */
function ShopRedirect() {
  const { search } = useLocation();
  return <Navigate to={`${APP_PATHS.shop}${search}`} replace />;
}

export const appRoutes = (
  // The boundary sits inside the guard so a broken gameplay screen shows the
  // forest fallback for /app only, instead of taking down the whole app the way
  // the single root boundary would. Parent/admin trees already do this.
  <Route path="/app" element={<ProtectedRoute><ErrorBoundary><Layout /></ErrorBoundary></ProtectedRoute>}>
    <Route index element={<DarkS><AppStart /></DarkS>} />
    <Route path="add-child" element={<DarkS><AddChild /></DarkS>} />
    <Route path="wie-speelt-er" element={<DarkS><WhoIsPlaying /></DarkS>} />
    <Route path="kies-je-buddy" element={<DarkS><ChooseBuddy /></DarkS>} />
    <Route path="home" element={<S><BuddyRoom /></S>} />
    <Route path="dashboard" element={<S><Dashboard /></S>} />
    <Route path="oefenen" element={<S><Practice /></S>} />
    <Route path="shop" element={<S><BuddyShop /></S>} />
    <Route path="exercises/math/:id" element={<S><Exercise /></S>} />
    <Route path="exercises/bonds/:id" element={<S><ExerciseNumberBond /></S>} />
    <Route path="exercises/language/:id" element={<S><ExerciseLanguage /></S>} />
    <Route path="exercises/dots/:id" element={<S><ExerciseDotCount /></S>} />
    <Route path="exercises/write-number/:id" element={<S><ExerciseWriteNumber /></S>} />
    <Route path="exercises/number-line/:id" element={<S><ExerciseNumberLine /></S>} />
    <Route path="exercises/comparison/:id" element={<S><ExerciseComparison /></S>} />
    <Route path="exercises/compare-objects/:id" element={<S><ExerciseCompareObjects /></S>} />
    <Route path="exercises/write-digit/:id" element={<S><ExerciseWriteDigit /></S>} />
    <Route path="exercises/money/:id" element={<S><ExerciseMoney /></S>} />
    <Route path="exercises/clock/:id" element={<S><ExerciseClock /></S>} />
    <Route path="exercises/sentence-doctor/:id" element={<S><ExerciseSentenceDoctor /></S>} />
    <Route path="exercises/split-box/:id" element={<S><ExerciseSplitBox /></S>} />
    <Route path="exercises/subtract-box/:id" element={<S><ExerciseSubtractBox /></S>} />
    <Route path="exercises/sound-house/:id" element={<S><ExerciseSoundHouse /></S>} />
    <Route path="exercises/picture-word/:id" element={<S><ExercisePictureWord /></S>} />
    <Route path="exercises/word-maker/:id" element={<S><ExerciseWordMaker /></S>} />
    <Route path="exercises/how-many/:id" element={<S><ExerciseHowMany /></S>} />
    <Route path="exercises/more-less/:id" element={<S><ExerciseMoreLess /></S>} />
    <Route path="exercises/number-match/:id" element={<S><ExerciseNumberMatch /></S>} />
    <Route path="exercises/rhyme/:id" element={<S><ExerciseRhyme /></S>} />
    <Route path="exercises/first-sound/:id" element={<S><ExerciseFirstSound /></S>} />
    <Route path="exercises/blend/:id" element={<S><ExerciseBlend /></S>} />
    <Route path="exercises/write-letter/:id" element={<S><ExerciseWriteLetter /></S>} />
    <Route path="exercises/sum-split/:id" element={<S><ExerciseSumSplit /></S>} />
    <Route path="exercises/even-odd/:id" element={<S><ExerciseEvenOdd /></S>} />
    <Route path="exercises/half-double/:id" element={<S><ExerciseHalfDouble /></S>} />
    <Route path="exercises/number-sense/:id" element={<S><ExerciseNumberSense /></S>} />
    <Route path="exercises/times-tables/:id" element={<S><ExerciseTimesTables /></S>} />
    <Route path="exercises/geometry-terms/:id" element={<S><ExerciseGeometryTerms /></S>} />
    <Route path="exercises/near-far/:id" element={<S><ExerciseNearFar /></S>} />
    <Route path="exercises/viewpoint/:id" element={<S><ExerciseViewpoint /></S>} />
    <Route path="badges" element={<S><BadgeOverview /></S>} />
    <Route path="badges/:id" element={<S><BadgeDetail /></S>} />

    {/* Old screens, kept as redirects: bookmarks and installed home-screen apps
        may still open them. The map and stage screens are gone — exercises are
        picked from the dashboard or the full list. */}
    <Route path="buddy-room" element={<Navigate to={APP_PATHS.home} replace />} />
    <Route path="buddy-room/shop" element={<ShopRedirect />} />
    <Route path="map" element={<Navigate to={APP_PATHS.practice} replace />} />
    <Route path="stage/*" element={<Navigate to={APP_PATHS.practice} replace />} />
    <Route path="progress" element={<Navigate to={APP_PATHS.home} replace />} />
  </Route>
);
