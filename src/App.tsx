import { Route, Routes } from 'react-router-dom';
import { Layout } from './layouts/Layout';
import { HomePage } from './pages/HomePage';
import { ListPage } from './pages/ListPage';
import { DetailPage } from './pages/DetailPage';
import { TrendsPage, TrendMonthPage, TrendArchivePage, TrendDetailPage } from './pages/TrendsPages';
import { SearchPage } from './pages/SearchPage';
import { MyPage } from './pages/MyPage';
import { RandomPage } from './pages/RandomPage';
import { BeginnersPage } from './pages/BeginnersPage';
import { AboutPage } from './pages/AboutPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="styles" element={<ListPage kind="style" />} />
        <Route path="styles/:id" element={<DetailPage kind="style" />} />
        <Route path="terms" element={<ListPage kind="term" />} />
        <Route path="terms/:id" element={<DetailPage kind="term" />} />
        <Route path="items" element={<ListPage kind="item" />} />
        <Route path="items/:id" element={<DetailPage kind="item" />} />
        <Route path="techniques" element={<ListPage kind="technique" />} />
        <Route path="techniques/:id" element={<DetailPage kind="technique" />} />
        <Route path="hairstyles" element={<ListPage kind="hairstyle" />} />
        <Route path="hairstyles/:id" element={<DetailPage kind="hairstyle" />} />
        <Route path="makeup" element={<ListPage kind="makeup" />} />
        <Route path="makeup/:id" element={<DetailPage kind="makeup" />} />
        <Route path="trends" element={<TrendsPage />} />
        <Route path="trends/archive" element={<TrendArchivePage />} />
        <Route path="trends/:month" element={<TrendMonthPage />} />
        <Route path="trends/:month/:id" element={<TrendDetailPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="mypage" element={<MyPage />} />
        <Route path="random" element={<RandomPage />} />
        <Route path="beginners" element={<BeginnersPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
