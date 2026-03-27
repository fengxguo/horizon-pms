"use client";

import { useState, useEffect, useCallback } from "react";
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
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2 } from "lucide-react";

interface Integrator {
  id: string;
  name: string;
  color: string;
  type: string;
  isHomeownerStay: boolean;
}

export default function IntegratorsPage() {
  const [integrators, setIntegrators] = useState<Integrator[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<Integrator | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    color: "#3B82F6",
    type: "ota",
    isHomeownerStay: false,
  });

  const fetchIntegrators = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/integrators");
    if (res.ok) {
      setIntegrators(await res.json());
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchIntegrators();
  }, [fetchIntegrators]);

  function openCreate() {
    setEditItem(null);
    setForm({ name: "", color: "#3B82F6", type: "ota", isHomeownerStay: false });
    setDialogOpen(true);
  }

  function openEdit(item: Integrator) {
    setEditItem(item);
    setForm({
      name: item.name,
      color: item.color,
      type: item.type,
      isHomeownerStay: item.isHomeownerStay,
    });
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!form.name || !form.type) return;
    setSubmitting(true);

    if (editItem) {
      await fetch(`/api/integrators/${editItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    } else {
      await fetch("/api/integrators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    }

    setDialogOpen(false);
    setEditItem(null);
    fetchIntegrators();
    setSubmitting(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this channel?")) return;
    await fetch(`/api/integrators/${id}`, { method: "DELETE" });
    fetchIntegrators();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Channels</h1>
          <p className="text-muted-foreground">
            Manage booking channels and integrators
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Add Channel
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Color</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : integrators.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                    No channels configured
                  </TableCell>
                </TableRow>
              ) : (
                integrators.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>
                      <span
                        className="inline-block h-5 w-5 rounded-full border"
                        style={{ backgroundColor: i.color }}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{i.name}</TableCell>
                    <TableCell>{i.type}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(i)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(i.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editItem ? "Edit Channel" : "Add Channel"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="chName">Name *</Label>
              <Input
                id="chName"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="chType">Type *</Label>
              <Input
                id="chType"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                placeholder="ota, direct, manual..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="chColor">Color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="chColor"
                  type="color"
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  className="h-10 w-10 cursor-pointer rounded border"
                />
                <Input
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  className="flex-1"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="chHomeowner"
                type="checkbox"
                checked={form.isHomeownerStay}
                onChange={(e) =>
                  setForm({ ...form, isHomeownerStay: e.target.checked })
                }
                className="h-4 w-4"
              />
              <Label htmlFor="chHomeowner">Homeowner Stay</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={submitting || !form.name || !form.type}
            >
              {submitting ? "Saving..." : editItem ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
