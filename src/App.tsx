import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ChakraProvider, ColorModeScript } from "@chakra-ui/react";
import theme from "./theme";
import { AuthProvider } from "./context/AuthContext";
import { DirectionProvider } from "./context/DirectionContext";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { AuthLayout } from "./layouts/AuthLayout";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import LoginPage from "./pages/Login";
import RegisterPage from "./pages/Register";
import DashboardPage from "./pages/Dashboard";
import DocumentsPage from "./pages/Documents";
import UsersPage from "./pages/Users";
import LogsPage from "./pages/Logs";
import SettingsPage from "./pages/Settings";
import NotFoundPage from "./pages/NotFound";
import DocumentDetailPage from "./pages/DocumentDetails";
import SmartSearch from "./pages/SmartSearch";
import DocumentVersionHistoryPage from "./pages/DocumentVersionHistory";
import WorkflowsPage         from "./pages/Workflows";
import WorkflowDetailPage    from "./pages/WorkflowDetail";
import WorkflowTemplatesPage from "./pages/WorkflowTemplates";
import NotificationsPage     from "./pages/Notifications";

export default function App() {
  return (
    <ChakraProvider theme={theme}>
      <ColorModeScript initialColorMode={theme.config.initialColorMode} />
      <DirectionProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              <Route
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<DashboardPage />} />
                <Route path="/documents" element={<DocumentsPage />} />
                <Route path="/smart-search" element={<SmartSearch />} />
                <Route path="/documents/:id/history" element={<DocumentVersionHistoryPage />} />
                <Route path="/documents/:id" element={<DocumentDetailPage />} />
                <Route path="/users" element={<UsersPage />} />
                <Route path="/workflows" element={<WorkflowsPage />} />
                <Route path="/workflows/templates" element={<WorkflowTemplatesPage />} />
                <Route path="/workflows/:id" element={<WorkflowDetailPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/logs" element={<LogsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              <Route path="/404" element={<NotFoundPage />} />
              <Route path="*" element={<Navigate to="/404" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </DirectionProvider>
    </ChakraProvider>
  );
}
