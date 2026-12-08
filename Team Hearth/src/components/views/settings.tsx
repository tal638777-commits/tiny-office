import { useApp } from "@/lib/app-context";
import { cn } from "@/lib/utils";
import { User, Bell, Palette, Shield, HardDrive, Key, Save, Loader2, TestTube, Globe, Database, Cloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useState } from "react";

export function SettingsView({ initialTab }: { initialTab?: string } = {}) {
  const { currentUser, updateProfile, changePassword, theme, toggleTheme, adminConfig, updateAdminConfig, testGoogleDrive } = useApp();
  const [activeTab, setActiveTab] = useState(initialTab || "profile");
  const [saving, setSaving] = useState(false);
  const [passwordData, setPasswordData] = useState({ current: "", new: "", confirm: "" });
  const [googleDrive, setGoogleDrive] = useState({ clientId: "", clientSecret: "", refreshToken: "", folderId: "" });

  const handleSaveProfile = async () => {
    setSaving(true);
    await updateProfile({ username: currentUser?.username, avatar: currentUser?.avatar });
    setSaving(false);
  };

  const handleChangePassword = async () => {
    if (passwordData.new !== passwordData.confirm) return;
    await changePassword(passwordData.current, passwordData.new);
    setPasswordData({ current: "", new: "", confirm: "" });
  };

  const handleSaveGoogleDrive = async () => {
    await updateAdminConfig({ googleDrive });
    await testGoogleDrive();
  };

  return (
    <TooltipProvider>
      <div className="flex h-full w-full flex-col">
        <div className="flex h-12 items-center justify-between border-b px-4">
          <h2 className="text-lg font-semibold">Settings</h2>
          {saving && <Loader2 className="h-5 w-5 animate-spin" />}
        </div>

        <div className="flex-1 overflow-auto p-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full grid grid-cols-5">
              <TabsTrigger value="profile"><User className="h-4 w-4 mr-2" />Profile</TabsTrigger>
              <TabsTrigger value="appearance"><Palette className="h-4 w-4 mr-2" />Appearance</TabsTrigger>
              <TabsTrigger value="notifications"><Bell className="h-4 w-4 mr-2" />Notifications</TabsTrigger>
              <TabsTrigger value="security"><Shield className="h-4 w-4 mr-2" />Security</TabsTrigger>
              <TabsTrigger value="integrations"><Cloud className="h-4 w-4 mr-2" />Integrations</TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="space-y-6 mt-4">
              <Card>
                <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <img src={currentUser?.avatar || ""} alt={currentUser?.username} className="h-20 w-20 rounded-full object-cover" />
                      <Button variant="outline" size="icon" className="absolute bottom-0 right-0 rounded-full"><span>📷</span></Button>
                    </div>
                    <div className="flex-1 space-y-2">
                      <h3 className="text-lg font-semibold">{currentUser?.username}</h3>
                      <p className="text-muted-foreground">{currentUser?.email}</p>
                    </div>
                  </div>
                  <Separator />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="username">Username</Label>
                      <Input id="username" defaultValue={currentUser?.username} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" type="email" defaultValue={currentUser?.email} disabled />
                    </div>
                  </div>
                  <Button onClick={handleSaveProfile} disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle>Change Password</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword">Current Password</Label>
                    <Input id="currentPassword" type="password" value={passwordData.current} onChange={(e) => setPasswordData({...passwordData, current: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New Password</Label>
                    <Input id="newPassword" type="password" value={passwordData.new} onChange={(e) => setPasswordData({...passwordData, new: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm New Password</Label>
                    <Input id="confirmPassword" type="password" value={passwordData.confirm} onChange={(e) => setPasswordData({...passwordData, confirm: e.target.value})} />
                  </div>
                  <Button onClick={handleChangePassword}>Change Password</Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="appearance" className="space-y-6 mt-4">
              <Card>
                <CardHeader><CardTitle>Theme</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Dark Mode</p>
                      <p className="text-sm text-muted-foreground">Use dark theme</p>
                    </div>
                    <Switch checked={theme === "dark"} onCheckedChange={toggleTheme} />
                  </div>
                  <Separator />
                  <div>
                    <Label>Accent Color</Label>
                    <Select defaultValue="indigo">
                      <SelectTrigger><SelectValue placeholder="Select accent" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="indigo">Indigo</SelectItem>
                        <SelectItem value="purple">Purple</SelectItem>
                        <SelectItem value="blue">Blue</SelectItem>
                        <SelectItem value="green">Green</SelectItem>
                        <SelectItem value="orange">Orange</SelectItem>
                        <SelectItem value="red">Red</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="notifications" className="space-y-6 mt-4">
              <Card>
                <CardHeader><CardTitle>Notifications</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Desktop Notifications</p>
                      <p className="text-sm text-muted-foreground">Show notifications when app is in background</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Sound</p>
                      <p className="text-sm text-muted-foreground">Play sound for new messages</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Mention Notifications</p>
                      <p className="text-sm text-muted-foreground">Notify when @mentioned</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="security" className="space-y-6 mt-4">
              <Card>
                <CardHeader><CardTitle>Security</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="font-medium">Change Password</h4>
                    <p className="text-sm text-muted-foreground">Update your password</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword">Current Password</Label>
                    <Input id="currentPassword" type="password" value={passwordData.current} onChange={(e) => setPasswordData({...passwordData, current: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New Password</Label>
                    <Input id="newPassword" type="password" value={passwordData.new} onChange={(e) => setPasswordData({...passwordData, new: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm New Password</Label>
                    <Input id="confirmPassword" type="password" value={passwordData.confirm} onChange={(e) => setPasswordData({...passwordData, confirm: e.target.value})} />
                  </div>
                  <Button onClick={handleChangePassword}>Change Password</Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="integrations" className="space-y-6 mt-4">
              {currentUser?.isAdmin && adminConfig && (
                <Card>
                  <CardHeader><CardTitle>Google Drive</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="clientId">Client ID</Label>
                      <Input id="clientId" value={googleDrive.clientId} onChange={(e) => setGoogleDrive({...googleDrive, clientId: e.target.value})} placeholder="Enter Google Client ID" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="clientSecret">Client Secret</Label>
                      <Input id="clientSecret" type="password" value={googleDrive.clientSecret} onChange={(e) => setGoogleDrive({...googleDrive, clientSecret: e.target.value})} placeholder="Enter Client Secret" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="refreshToken">Refresh Token</Label>
                      <Input id="refreshToken" type="password" value={googleDrive.refreshToken} onChange={(e) => setGoogleDrive({...googleDrive, refreshToken: e.target.value})} placeholder="Enter Refresh Token (run node auth_setup.js)" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="folderId">Drive Folder ID</Label>
                      <Input id="folderId" value={googleDrive.folderId} onChange={(e) => setGoogleDrive({...googleDrive, folderId: e.target.value})} placeholder="Enter Drive Folder ID" />
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handleSaveGoogleDrive}>Save & Test</Button>
                      <Button variant="outline" onClick={() => testGoogleDrive()}>Test Connection</Button>
                    </div>
                  </CardContent>
                </Card>
              )}
              {!currentUser?.isAdmin && (
                <Card>
                  <CardContent className="text-center py-8 text-muted-foreground">
                    <p>Integrations settings are only available to administrators.</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </TooltipProvider>
  );
}
