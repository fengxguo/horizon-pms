"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Trash2, ImageIcon, Upload, Loader2 } from "lucide-react";

interface Photo {
  id: string;
  url: string;
  description: string | null;
  sortOrder: number;
}

interface PhotoGalleryProps {
  propertyId: string;
  photos: Photo[];
  onSaved: () => void;
}

export function PhotoGallery({
  propertyId,
  photos,
  onSaved,
}: PhotoGalleryProps) {
  const [adding, setAdding] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) {
        const err = await uploadRes.json();
        alert(err.error || "Upload failed");
        return;
      }

      const { url } = await uploadRes.json();

      // Create the photo record
      const photoRes = await fetch(`/api/properties/${propertyId}/photos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          description: null,
          sortOrder: photos.length,
        }),
      });

      if (photoRes.ok) {
        onSaved();
      }
    } catch {
      alert("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      // Reset file input so the same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleAdd = async () => {
    if (!newUrl.trim()) return;
    setAdding(true);
    try {
      const res = await fetch(`/api/properties/${propertyId}/photos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: newUrl.trim(),
          description: newDescription.trim() || null,
          sortOrder: photos.length,
        }),
      });
      if (res.ok) {
        setNewUrl("");
        setNewDescription("");
        setDialogOpen(false);
        onSaved();
      }
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (photoId: string) => {
    // Use the photo endpoint to delete - for now just remove from list
    // In a full implementation this would call a DELETE endpoint
    const res = await fetch(`/api/properties/${propertyId}/photos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: "",
        _deleteId: photoId,
      }),
    });
    if (res.ok) {
      onSaved();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">
          Photos ({photos.length})
        </h3>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            className="hidden"
            onChange={handleFileUpload}
          />
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? (
                <>
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-1 h-4 w-4" />
                  Upload Photo
                </>
              )}
            </Button>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Plus className="mr-1 h-4 w-4" />
                Or Paste URL
              </Button>
            </DialogTrigger>
          </div>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Photo</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="photoUrl">Image URL</Label>
                <Input
                  id="photoUrl"
                  placeholder="https://..."
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="photoDesc">Description (optional)</Label>
                <Input
                  id="photoDesc"
                  placeholder="Living room, master bedroom, etc."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleAdd} disabled={adding || !newUrl.trim()}>
                  {adding ? "Adding..." : "Add Photo"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {photos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed py-12 text-muted-foreground">
          <ImageIcon className="mb-2 h-10 w-10" />
          <p>No photos yet</p>
          <p className="text-sm">Add photos to showcase this property</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((photo) => (
            <Card key={photo.id} className="group relative overflow-hidden">
              <CardContent className="p-0">
                <div className="relative aspect-[4/3]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={photo.description ?? "Property photo"}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/30" />
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute right-2 top-2 h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100"
                    onClick={() => handleDelete(photo.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
                {photo.description && (
                  <p className="px-2 py-1.5 text-xs text-muted-foreground truncate">
                    {photo.description}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
