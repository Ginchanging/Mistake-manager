import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardPage } from "@/pages/dashboard-page";
import { NotFoundPage } from "@/pages/not-found-page";
import { ProblemDetailPage } from "@/pages/problem-detail-page";
import { ProblemEditorPage } from "@/pages/problem-editor-page";
import { ProblemsPage } from "@/pages/problems-page";
import { SettingsPage } from "@/pages/settings-page";
import { StatsPage } from "@/pages/stats-page";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "problems", element: <ProblemsPage /> },
      { path: "problems/new", element: <ProblemEditorPage /> },
      { path: "problems/:id", element: <ProblemDetailPage /> },
      { path: "problems/:id/edit", element: <ProblemEditorPage /> },
      { path: "stats", element: <StatsPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

