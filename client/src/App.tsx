import { Route, Routes } from "react-router-dom";

import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { HomePage } from "@/pages/HomePage";
import { AccountsPage } from "@/pages/AccountsPage";
import { OperationsPage } from "@/pages/OperationsPage";
import { RequireAuth } from "@/pages/RequireAuth";
import { CategoriesPage } from "@/pages/CategoriesPage";
import { StatisticsPage } from "@/pages/StatisticsPage";
import { AppLayout } from "@/components/AppLayout";
import { ReloadPrompt } from "@/components/ReloadPrompt";

import "./App.css";

function App() {
  return (
    <>
      <ReloadPrompt />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route path="/" element={<HomePage />} />
          <Route path="/accounts" element={<AccountsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/operations" element={<OperationsPage />} />
          <Route path="/statistics" element={<StatisticsPage />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;
