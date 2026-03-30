import React, { useState } from "react";
import { useListUsers, useCreateUser, useDeleteUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, Shield, Mail, Clock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { BadgeCustom } from "@/components/ui/badge-custom";

export default function Settings() {
  const { data: users, isLoading } = useListUsers();
  const createUserMutation = useCreateUser();
  const deleteUserMutation = useDeleteUser();
  const queryClient = useQueryClient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "", email: "", role: "team_member" as any, availableHoursPerWeek: 40
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createUserMutation.mutate({ data: formData }, {
      onSuccess: () => {
        setIsModalOpen(false);
        setFormData({ name: "", email: "", role: "team_member", availableHoursPerWeek: 40 });
        queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      }
    });
  };

  const handleDelete = (id: number) => {
    if(confirm("Are you sure you want to remove this user?")) {
      deleteUserMutation.mutate({ id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/users"] })
      });
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Configuration</h1>
          <p className="text-muted-foreground mt-1">Manage system settings and user access.</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="h-5 w-5 mr-2" /> Add User
        </Button>
      </div>

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="font-display text-xl">User Management</CardTitle>
          <CardDescription>Control who has access to the task manager and their weekly capacity.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading users...</div>
          ) : (
            <ul className="divide-y divide-border">
              {users?.map(user => (
                <li key={user.id} className="p-4 sm:px-6 hover:bg-secondary/30 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-lg shadow-inner">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground text-base">{user.name}</h4>
                      <div className="flex items-center text-sm text-muted-foreground gap-3 mt-1">
                        <span className="flex items-center"><Mail className="h-3.5 w-3.5 mr-1"/> {user.email}</span>
                        <span className="flex items-center"><Clock className="h-3.5 w-3.5 mr-1"/> {user.availableHoursPerWeek}h/week</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                    <BadgeCustom variant="outline" className="capitalize">
                      <Shield className="h-3 w-3 mr-1.5 opacity-70" />
                      {user.role.replace('_', ' ')}
                    </BadgeCustom>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => handleDelete(user.id)}
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))}
              {users?.length === 0 && (
                <li className="p-8 text-center text-muted-foreground">No users configured.</li>
              )}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Add New User</DialogTitle>
            <DialogDescription>Enter the user's details below.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="user-name">Full Name</Label>
              <Input id="user-name" required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-email">Email Address</Label>
              <Input id="user-email" required type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={formData.role} onValueChange={(val) => setFormData({...formData, role: val as any})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="project_manager">Project Manager</SelectItem>
                    <SelectItem value="team_member">Team Member</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-hours">Capacity (hrs/wk)</Label>
                <Input id="user-hours" type="number" min="0" max="168" value={formData.availableHoursPerWeek} onChange={e => setFormData({...formData, availableHoursPerWeek: Number(e.target.value)})} />
              </div>
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createUserMutation.isPending}>{createUserMutation.isPending ? "Adding..." : "Add User"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
