import { useMemo, useState } from "react";
import { Download, RefreshCcw, Save, Upload } from "lucide-react";
import { open, save } from "@tauri-apps/plugin-dialog";
import { readTextFile } from "@tauri-apps/plugin-fs";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { MODEL_LABELS } from "@/lib/constants";
import { useSettingsStore } from "@/store/settings-store";
import { importExportService } from "@/services/import-export-service";
import type { ProviderName, ThemeMode } from "@/types";
import { isTauriApp } from "@/services/storage";
import { useProblemStore } from "@/store/problem-store";

export function SettingsPage() {
  const settings = useSettingsStore((state) => state.settings);
  const providerKeys = useSettingsStore((state) => state.providerKeys);
  const saveSettings = useSettingsStore((state) => state.saveSettings);
  const setProviderConfig = useSettingsStore((state) => state.setProviderConfig);
  const setCurrentProvider = useSettingsStore((state) => state.setCurrentProvider);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const setProviderApiKey = useSettingsStore((state) => state.setProviderApiKey);
  const removeProviderApiKey = useSettingsStore((state) => state.removeProviderApiKey);
  const loadProblems = useProblemStore((state) => state.loadProblems);
  const loadDashboard = useProblemStore((state) => state.loadDashboard);
  const loadStatistics = useProblemStore((state) => state.loadStatistics);

  const [subjectText, setSubjectText] = useState(settings.subjectOptions.join(","));
  const [statusText, setStatusText] = useState(settings.statusOptions.join(","));
  const [jsonPayload, setJsonPayload] = useState("");

  const providers = useMemo(() => Object.keys(settings.providerConfigs) as ProviderName[], [settings.providerConfigs]);

  const persistCustomOptions = async () => {
    const subjects = subjectText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const statuses = statusText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const next = {
      ...settings,
      subjectOptions: subjects.length ? subjects : settings.subjectOptions,
      statusOptions: statuses.length ? (statuses as typeof settings.statusOptions) : settings.statusOptions,
    };
    await saveSettings(next);
    toast.success("学科与状态选项已保存");
  };

  const doImport = async () => {
    try {
      if (jsonPayload.trim()) {
        await importExportService.importFromJson(jsonPayload);
      } else if (isTauriApp) {
        const path = await open({
          multiple: false,
          filters: [{ name: "JSON", extensions: ["json"] }],
        });
        if (!path || Array.isArray(path)) return;
        const text = await readTextFile(path);
        await importExportService.importFromJson(text);
      } else {
        toast.error("请在文本框粘贴 JSON 或在 Tauri 模式下选择文件导入");
        return;
      }
      await loadProblems();
      await loadDashboard();
      await loadStatistics(30);
      toast.success("数据导入完成");
    } catch (error) {
      toast.error((error as Error).message || "导入失败");
    }
  };

  const doBackup = async () => {
    if (!isTauriApp) {
      toast.error("数据库备份仅支持 Tauri 桌面模式");
      return;
    }
    const path = await save({
      defaultPath: `mistake-manager-backup-${Date.now()}.db`,
      filters: [{ name: "SQLite", extensions: ["db", "sqlite"] }],
    });
    if (!path) return;
    await importExportService.backupDatabase(path);
    toast.success("数据库备份完成");
  };

  const doRestore = async () => {
    if (!isTauriApp) {
      toast.error("数据库恢复仅支持 Tauri 桌面模式");
      return;
    }
    const path = await open({
      multiple: false,
      filters: [{ name: "SQLite", extensions: ["db", "sqlite"] }],
    });
    if (!path || Array.isArray(path)) return;
    await importExportService.restoreDatabase(path);
    await loadProblems();
    await loadDashboard();
    await loadStatistics(30);
    toast.success("数据库已恢复");
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>主题与模型</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label>主题</Label>
            <Select value={settings.theme} onValueChange={(value) => void setTheme(value as ThemeMode)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="system">跟随系统</SelectItem>
                <SelectItem value="light">亮色</SelectItem>
                <SelectItem value="dark">暗色</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>默认模型提供商</Label>
            <Select value={settings.currentModelProvider} onValueChange={(value) => void setCurrentProvider(value as ProviderName)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {providers.map((provider) => (
                  <SelectItem key={provider} value={provider}>
                    {MODEL_LABELS[provider]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>开发态 Mock 回退</Label>
            <div className="inline-flex items-center gap-2">
              <Switch
                checked={settings.enableDevMockFallback}
                onCheckedChange={(checked) =>
                  void saveSettings({
                    ...settings,
                    enableDevMockFallback: checked,
                  })
                }
              />
              <span className="text-sm text-muted-foreground">Provider 失败时可用本地演示响应</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Provider API 配置</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {providers.map((provider) => (
            <div key={provider} className="rounded-lg border border-border/70 p-3">
              <h4 className="mb-2 font-medium">{MODEL_LABELS[provider]}</h4>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
                <div className="space-y-1 lg:col-span-2">
                  <Label>API Key</Label>
                  <div className="flex gap-2">
                    <Input
                      type="password"
                      value={providerKeys[provider] || ""}
                      onChange={(event) => void setProviderApiKey(provider, event.target.value)}
                    />
                    <Button variant="outline" onClick={() => void removeProviderApiKey(provider)}>
                      清空
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Base URL</Label>
                  <Input
                    value={settings.providerConfigs[provider].baseUrl}
                    onChange={(event) => void setProviderConfig(provider, { baseUrl: event.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Model</Label>
                  <Input
                    value={settings.providerConfigs[provider].model}
                    onChange={(event) => void setProviderConfig(provider, { model: event.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>超时(ms)</Label>
                  <Input
                    type="number"
                    value={settings.providerConfigs[provider].timeoutMs}
                    onChange={(event) =>
                      void setProviderConfig(provider, {
                        timeoutMs: Number(event.target.value || 45000),
                      })
                    }
                  />
                </div>
              </div>
            </div>
          ))}
          <Button
            onClick={() =>
              void saveSettings({
                ...settings,
              })
            }
          >
            <Save className="mr-1 h-4 w-4" />
            保存 Provider 配置
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>科目与状态自定义</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>科目选项（逗号分隔）</Label>
            <Textarea value={subjectText} onChange={(event) => setSubjectText(event.target.value)} rows={5} />
          </div>
          <div className="space-y-2">
            <Label>状态选项（逗号分隔）</Label>
            <Textarea value={statusText} onChange={(event) => setStatusText(event.target.value)} rows={5} />
          </div>
          <div className="md:col-span-2">
            <Button onClick={() => void persistCustomOptions()}>
              <Save className="mr-1 h-4 w-4" />
              保存选项
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>数据导入 / 导出</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void importExportService.exportAsJson()}>
              <Download className="mr-1 h-4 w-4" />
              导出 JSON
            </Button>
            <Button onClick={() => void doImport()}>
              <Upload className="mr-1 h-4 w-4" />
              导入 JSON
            </Button>
            <Button variant="outline" onClick={() => void doBackup()}>
              <Save className="mr-1 h-4 w-4" />
              导出数据库备份
            </Button>
            <Button variant="outline" onClick={() => void doRestore()}>
              <RefreshCcw className="mr-1 h-4 w-4" />
              恢复数据库备份
            </Button>
          </div>
          <Textarea
            placeholder="可粘贴 JSON 内容后点击导入（浏览器模式推荐）"
            rows={8}
            value={jsonPayload}
            onChange={(event) => setJsonPayload(event.target.value)}
          />
        </CardContent>
      </Card>
    </div>
  );
}

