import { Route, Routes } from "react-router-dom";

import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { HomePage } from "@/pages/HomePage";
import { AccountsPage } from "@/pages/AccountsPage";
import { OperationsPage } from "@/pages/OperationsPage";
import { RequireAuth } from "@/pages/RequireAuth";
import { CategoriesPage } from "@/pages/CategoriesPage";
import { StatisticsPage } from "@/pages/StatisticsPage";
import { ReloadPrompt } from "@/components/ReloadPrompt";

import "./App.css";

function App() {
  return (
    <>
      <ReloadPrompt />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <HomePage />
            </RequireAuth>
          }
        />
        <Route
          path="/accounts"
          element={
            <RequireAuth>
              <AccountsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/categories"
          element={
            <RequireAuth>
              <CategoriesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/operations"
          element={
            <RequireAuth>
              <OperationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/statistics"
          element={
            <RequireAuth>
              <StatisticsPage />
            </RequireAuth>
          }
        />
      </Routes>
    </>
  );
}

export default App;
