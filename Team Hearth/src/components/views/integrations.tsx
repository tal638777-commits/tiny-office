import { useApp } from "@/lib/app-context";
import { cn } from "@/lib/utils";
import { Plus, Search, Plug, CheckCircle, AlertCircle, Settings, ExternalLink, TestTube, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";

const INTEGRATIONS = [
  { id: "google-drive", name: "Google Drive", description: "File storage and sharing", icon: "☁️", configured: false },
  { id: "slack", name: "Slack", description: "Team messaging and notifications", icon: "💬", configured: false },
  { id: "github", name: "GitHub", description: "Code repositories and CI/CD", icon: "🐙", configured: false },
  { id: "jira", name: "Jira", description: "Project tracking and issues", icon: "📋", configured: false },
  { id: "notion", name: "Notion", description: "Documentation and wiki", icon: "📝", configured: false },
  { id: "zoom", name: "Zoom", description: "Video conferencing", icon: "📹", configured: false },
] as const;

export function IntegrationsView() {
  const { adminConfig, updateAdminConfig, testIntegration } = useApp();
  const [search, setSearch] = useState("");

  const filtered = INTEGRATIONS.filter((i) =>
    i.name.toLowerCase().includes(search.toLowerCase()) ||
    i.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <TooltipProvider>
      <div className="flex h-full w-full flex-col">
        <div className="flex h-12 items-center justify-between border-b px-4">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold">Integrations</h2>
            <Input
              placeholder="Search integrations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((integration) => (
              <Card key={integration.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{integration.icon}</span>
                      <div>
                        <CardTitle>{integration.name}</CardTitle>
                        <p className="text-sm text-muted-foreground">{integration.description}</p>
                      </div>
                    </div>
                    <Badge variant={integration.configured ? "default" : "secondary"}>
                      {integration.configured ? "Connected" : "Not configured"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Enabled</p>
                      <p className="text-sm text-muted-foreground">Allow this integration to access your data</p>
                    </div>
                    <Switch defaultChecked={integration.configured} />
                  </div>
                  <Separator />
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => testIntegration(integration.id)}>
                      <TestTube className="h-3 w-3 mr-1" />
                      Test
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => {}}><Settings className="h-3 w-3 mr-1" />Configure</Button>
                    <Button variant="outline" size="sm" onClick={() => {}}><ExternalLink className="h-3 w-3 mr-1" />Docs</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
