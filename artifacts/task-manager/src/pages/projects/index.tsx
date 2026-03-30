import React, { useState } from "react";
import { Link } from "wouter";
import { useListProjects, useCreateProject } from "@workspace/api-client-react";
import { formatDate } from "@/lib/utils";
import { BadgeCustom } from "@/components/ui/badge-custom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Plus, Search, Calendar, ChevronRight, FolderKanban } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function ProjectsList() {
  const { data: projects, isLoading } = useListProjects();
  const createMutation = useCreateProject();
  const queryClient = useQueryClient();
  
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    status: "not_started" as const,
    startDate: "",
    endDate: ""
  });

  const filteredProjects = projects?.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ data: formData }, {
      onSuccess: () => {
        setIsCreateModalOpen(false);
        queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
        setFormData({ name: "", description: "", status: "not_started", startDate: "", endDate: "" });
      }
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Projects</h1>
          <p className="text-muted-foreground mt-1">Manage and track all your organization's projects.</p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="h-5 w-5 mr-2" />
          New Project
        </Button>
      </div>

      <Card className="border-border overflow-hidden">
        <div className="p-4 border-b border-border bg-secondary/30 flex justify-between items-center">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input 
              type="text" 
              placeholder="Search projects..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground">Loading projects...</div>
        ) : filteredProjects?.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">
            <div className="mx-auto w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
              <FolderKanban className="h-8 w-8 opacity-50" />
            </div>
            <p className="text-lg font-medium text-foreground">No projects found</p>
            <p className="mt-1">Get started by creating a new project.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 divide-y divide-border/50">
            {filteredProjects?.map(project => (
              <Link key={project.id} href={`/projects/${project.id}`} className="block">
                <div className="p-5 hover:bg-secondary/50 transition-colors group flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                        {project.name}
                      </h3>
                      <BadgeCustom variant="status" value={project.status} />
                    </div>
                    {project.description && (
                      <p className="text-sm text-muted-foreground line-clamp-1 mb-3">{project.description}</p>
                    )}
                    <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
                      {project.startDate && (
                        <div className="flex items-center">
                          <Calendar className="h-3.5 w-3.5 mr-1.5 opacity-70" />
                          Start: {formatDate(project.startDate)}
                        </div>
                      )}
                      {project.endDate && (
                        <div className="flex items-center">
                          <Calendar className="h-3.5 w-3.5 mr-1.5 opacity-70" />
                          End: {formatDate(project.endDate)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center">
                    <div className="h-8 w-8 rounded-full bg-background border border-border flex items-center justify-center group-hover:border-primary group-hover:bg-primary/5 transition-all">
                      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Create New Project</DialogTitle>
            <DialogDescription>Fill in the details below to create a new project.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="project-name">Project Name <span className="text-destructive">*</span></Label>
              <Input 
                id="project-name"
                required
                type="text" 
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                placeholder="e.g. Website Redesign"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-desc">Description</Label>
              <Textarea 
                id="project-desc"
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
                placeholder="Project goals and overview..."
                className="min-h-[100px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start-date">Start Date</Label>
                <Input 
                  id="start-date"
                  type="date" 
                  value={formData.startDate}
                  onChange={e => setFormData({...formData, startDate: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end-date">End Date</Label>
                <Input 
                  id="end-date"
                  type="date" 
                  value={formData.endDate}
                  onChange={e => setFormData({...formData, endDate: e.target.value})}
                />
              </div>
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsCreateModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Creating..." : "Create Project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
