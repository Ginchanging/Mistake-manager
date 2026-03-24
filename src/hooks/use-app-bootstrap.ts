import { useEffect, useState } from "react";
import { problemService } from "@/services/problem-service";
import { useProblemStore } from "@/store/problem-store";
import { useSettingsStore } from "@/store/settings-store";

export function useAppBootstrap() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string>();
  const loadSettings = useSettingsStore((state) => state.loadSettings);
  const loadProblems = useProblemStore((state) => state.loadProblems);
  const loadTags = useProblemStore((state) => state.loadTags);
  const loadDashboard = useProblemStore((state) => state.loadDashboard);
  const loadStatistics = useProblemStore((state) => state.loadStatistics);

  useEffect(() => {
    let active = true;
    const boot = async () => {
      try {
        await problemService.init();
        await loadSettings();
        await loadProblems();
        await loadTags();
        await loadDashboard();
        await loadStatistics(30);
        if (active) setReady(true);
      } catch (bootError) {
        if (active) setError((bootError as Error).message);
      }
    };
    void boot();
    return () => {
      active = false;
    };
  }, [loadDashboard, loadProblems, loadSettings, loadStatistics, loadTags]);

  return { ready, error };
}

