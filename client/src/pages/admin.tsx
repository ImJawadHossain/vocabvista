import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { insertVocabularyGroupSchema, type VocabularyGroup } from "@shared/schema";
import Navbar from "@/components/navbar";
import { useEffect } from "react";

export default function Admin() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedGroupForUpload, setSelectedGroupForUpload] = useState<string>("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const { data: groups, isLoading: groupsLoading, error: groupsError } = useQuery({
    queryKey: ["/api/vocabulary-groups"],
    enabled: !!user,
    retry: false,
  });

  const form = useForm({
    resolver: zodResolver(insertVocabularyGroupSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const createGroupMutation = useMutation({
    mutationFn: async (data: { name: string; description: string }) => {
      return await apiRequest("POST", "/api/vocabulary-groups", data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Vocabulary group created successfully",
      });
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/vocabulary-groups"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create vocabulary group",
        variant: "destructive",
      });
    },
  });

  const uploadCsvMutation = useMutation({
    mutationFn: async (data: { groupId: string; file: File }) => {
      const formData = new FormData();
      formData.append('csv', data.file);
      
      const response = await fetch(`/api/vocabulary-groups/${data.groupId}/upload-csv`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Success",
        description: `Uploaded ${data.wordsCreated} words in ${data.setsCreated} sets`,
      });
      setUploadFile(null);
      setSelectedGroupForUpload("");
      queryClient.invalidateQueries({ queryKey: ["/api/vocabulary-groups"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to upload CSV file",
        variant: "destructive",
      });
    },
  });

  const deleteGroupMutation = useMutation({
    mutationFn: async (groupId: string) => {
      await apiRequest("DELETE", `/api/vocabulary-groups/${groupId}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Vocabulary group deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/vocabulary-groups"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to delete vocabulary group",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (groupsError && isUnauthorizedError(groupsError as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [groupsError, toast]);

  const onCreateGroup = (data: { name: string; description: string }) => {
    createGroupMutation.mutate(data);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'text/csv') {
      setUploadFile(file);
    } else {
      toast({
        title: "Invalid File",
        description: "Please select a CSV file",
        variant: "destructive",
      });
    }
  };

  const handleUploadCsv = () => {
    if (!selectedGroupForUpload || !uploadFile) {
      toast({
        title: "Missing Information",
        description: "Please select a group and upload a CSV file",
        variant: "destructive",
      });
      return;
    }
    
    uploadCsvMutation.mutate({
      groupId: selectedGroupForUpload,
      file: uploadFile,
    });
  };

  const handleDeleteGroup = (groupId: string) => {
    if (window.confirm("Are you sure you want to delete this group? This action cannot be undone.")) {
      deleteGroupMutation.mutate(groupId);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
            <p className="text-muted-foreground">Manage vocabulary groups and track user progress</p>
          </div>
          <Link href="/">
            <Button variant="secondary" data-testid="button-back-dashboard">
              <i className="fas fa-arrow-left mr-2"></i>
              Back to Dashboard
            </Button>
          </Link>
        </div>

        {/* Admin Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">Total Groups</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-total-groups">
                    {(groups as VocabularyGroup[])?.length || 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <i className="fas fa-layer-group text-primary text-xl"></i>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">Active Users</p>
                  <p className="text-2xl font-bold text-foreground">-</p>
                </div>
                <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                  <i className="fas fa-users text-accent text-xl"></i>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">Total Words</p>
                  <p className="text-2xl font-bold text-foreground">-</p>
                </div>
                <div className="w-12 h-12 bg-secondary/50 rounded-lg flex items-center justify-center">
                  <i className="fas fa-book text-secondary-foreground text-xl"></i>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">CSV Uploads</p>
                  <p className="text-2xl font-bold text-foreground">-</p>
                </div>
                <div className="w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center">
                  <i className="fas fa-upload text-destructive text-xl"></i>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Create New Group */}
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold text-foreground mb-4">Create New Group</h2>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onCreateGroup)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Group Name</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., IELTS Vocabulary" 
                            {...field} 
                            data-testid="input-group-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Brief description of the vocabulary group"
                            className="h-24 resize-none"
                            {...field}
                            data-testid="textarea-group-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={createGroupMutation.isPending}
                    data-testid="button-create-group"
                  >
                    <i className="fas fa-plus mr-2"></i>
                    {createGroupMutation.isPending ? "Creating..." : "Create Group"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          {/* Bulk Upload */}
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold text-foreground mb-4">Bulk Upload Words</h2>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="group-select">Select Group</Label>
                  <Select 
                    value={selectedGroupForUpload} 
                    onValueChange={setSelectedGroupForUpload}
                  >
                    <SelectTrigger data-testid="select-upload-group">
                      <SelectValue placeholder="Choose a group" />
                    </SelectTrigger>
                    <SelectContent>
                      {(groups as VocabularyGroup[])?.map((group) => (
                        <SelectItem key={group.id} value={group.id}>
                          {group.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="csv-upload">Upload CSV File</Label>
                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                    <i className="fas fa-cloud-upload-alt text-muted-foreground text-2xl mb-2"></i>
                    <p className="text-muted-foreground mb-2">
                      {uploadFile ? uploadFile.name : "Drop your CSV file here or browse"}
                    </p>
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleFileChange}
                      className="hidden"
                      id="csv-upload"
                      data-testid="input-csv-upload"
                    />
                    <Button 
                      variant="outline" 
                      onClick={() => document.getElementById('csv-upload')?.click()}
                      type="button"
                    >
                      Browse Files
                    </Button>
                    <p className="text-xs text-muted-foreground mt-2">
                      Format: English, Bangla, Definition, Example
                    </p>
                  </div>
                </div>
                <Button 
                  className="w-full bg-accent hover:bg-accent/80 text-accent-foreground"
                  onClick={handleUploadCsv}
                  disabled={uploadCsvMutation.isPending || !selectedGroupForUpload || !uploadFile}
                  data-testid="button-upload-csv"
                >
                  <i className="fas fa-upload mr-2"></i>
                  {uploadCsvMutation.isPending ? "Processing..." : "Process Upload"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Existing Groups Management */}
        <Card>
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold text-foreground mb-6">Manage Existing Groups</h2>
            {groupsLoading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Loading groups...</p>
              </div>
            ) : !groups || (groups as VocabularyGroup[])?.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No vocabulary groups found. Create your first group above.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Group Name</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Description</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Created</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(groups as VocabularyGroup[])?.map((group) => (
                      <tr 
                        key={group.id} 
                        className="border-b border-border hover:bg-muted/30 transition-colors"
                        data-testid={`row-group-${group.id}`}
                      >
                        <td className="py-4 px-4">
                          <p className="font-medium text-foreground" data-testid={`text-group-name-${group.id}`}>
                            {group.name}
                          </p>
                        </td>
                        <td className="py-4 px-4">
                          <p className="text-sm text-muted-foreground" data-testid={`text-group-description-${group.id}`}>
                            {group.description || "No description"}
                          </p>
                        </td>
                        <td className="py-4 px-4 text-muted-foreground text-sm">
                          {group.createdAt ? new Date(group.createdAt).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center space-x-2">
                            <Link href={`/study-sets/${group.id}`}>
                              <Button 
                                variant="secondary" 
                                size="sm"
                                data-testid={`button-view-group-${group.id}`}
                              >
                                <i className="fas fa-eye mr-1"></i>
                                View
                              </Button>
                            </Link>
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => handleDeleteGroup(group.id)}
                              disabled={deleteGroupMutation.isPending}
                              data-testid={`button-delete-group-${group.id}`}
                            >
                              <i className="fas fa-trash mr-1"></i>
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
