"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Plus, Send, Trash2, ImageIcon } from "lucide-react";
import { formatCents, formatDate } from "@/lib/utils";
import { StatusWorkflow } from "@/components/work-orders/status-workflow";

interface WorkOrderDetail {
  id: string;
  description: string;
  status: string;
  invoiceNumber: string | null;
  scheduledDate: string | null;
  executedDate: string | null;
  completedDate: string | null;
  photosBefore: string[] | null;
  photosAfter: string[] | null;
  createdAt: string;
  property: {
    id: string;
    code: string;
    titleEn: string;
    address: string | null;
  };
  createdByUser: { id: string; name: string } | null;
  assignedToUser: { id: string; name: string } | null;
  services: Array<{
    id: string;
    title: string;
    amount: number;
    cost: number;
    isTaxable: boolean;
  }>;
  comments: Array<{
    id: string;
    text: string;
    createdAt: string;
    user: { id: string; name: string; avatarUrl: string | null };
  }>;
  alerts: Array<{
    id: string;
    date: string;
    note: string | null;
  }>;
}

export default function WorkOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [workOrder, setWorkOrder] = useState<WorkOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [description, setDescription] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [saving, setSaving] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [addingComment, setAddingComment] = useState(false);
  const [newServiceTitle, setNewServiceTitle] = useState("");
  const [newServiceAmount, setNewServiceAmount] = useState("");
  const [newServiceCost, setNewServiceCost] = useState("");
  const [addingService, setAddingService] = useState(false);

  const fetchWorkOrder = async () => {
    setLoading(true);
    const res = await fetch(`/api/work-orders/${id}`);
    const json = await res.json();
    if (json.success) {
      setWorkOrder(json.data);
      setDescription(json.data.description);
      setInvoiceNumber(json.data.invoiceNumber ?? "");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchWorkOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleStatusChange = async (newStatus: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/work-orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        await fetchWorkOrder();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDetails = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/work-orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          invoiceNumber: invoiceNumber || null,
        }),
      });
      if (res.ok) {
        await fetchWorkOrder();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    setAddingComment(true);
    try {
      const res = await fetch(`/api/work-orders/${id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: newComment }),
      });
      if (res.ok) {
        setNewComment("");
        await fetchWorkOrder();
      }
    } finally {
      setAddingComment(false);
    }
  };

  const handleAddService = async () => {
    if (!newServiceTitle.trim()) return;
    setAddingService(true);
    try {
      const res = await fetch(`/api/work-orders/${id}/services`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newServiceTitle,
          amount: Math.round(parseFloat(newServiceAmount || "0") * 100),
          cost: Math.round(parseFloat(newServiceCost || "0") * 100),
        }),
      });
      if (res.ok) {
        setNewServiceTitle("");
        setNewServiceAmount("");
        setNewServiceCost("");
        await fetchWorkOrder();
      }
    } finally {
      setAddingService(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <p className="text-muted-foreground">Loading work order...</p>
      </div>
    );
  }

  if (!workOrder) {
    return (
      <div className="flex h-48 items-center justify-center">
        <p className="text-muted-foreground">Work order not found.</p>
      </div>
    );
  }

  const photosBefore = Array.isArray(workOrder.photosBefore)
    ? workOrder.photosBefore
    : [];
  const photosAfter = Array.isArray(workOrder.photosAfter)
    ? workOrder.photosAfter
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Work Order #{workOrder.id.slice(-8).toUpperCase()}
          </h1>
          <p className="text-sm text-muted-foreground">
            {workOrder.property.code} - {workOrder.property.titleEn}
            {workOrder.property.address && ` | ${workOrder.property.address}`}
          </p>
        </div>
      </div>

      {/* Status Workflow */}
      <StatusWorkflow
        currentStatus={workOrder.status}
        onStatusChange={handleStatusChange}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Details */}
        <div className="space-y-6 lg:col-span-2">
          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Invoice Number</Label>
                  <Input
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="INV-001"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Created</Label>
                  <p className="text-sm text-muted-foreground pt-2">
                    {formatDate(workOrder.createdAt)} by{" "}
                    {workOrder.createdByUser?.name ?? "System"}
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  onClick={handleSaveDetails}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Details"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Service Line Items */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Service Line Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Service</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">Cost</TableHead>
                      <TableHead className="text-center">Taxable</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {workOrder.services.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-12 text-center">
                          No services added.
                        </TableCell>
                      </TableRow>
                    ) : (
                      workOrder.services.map((svc) => (
                        <TableRow key={svc.id}>
                          <TableCell className="font-medium">
                            {svc.title}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCents(svc.amount)}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCents(svc.cost)}
                          </TableCell>
                          <TableCell className="text-center">
                            {svc.isTaxable ? "Yes" : "No"}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Add service row */}
              <div className="flex items-end gap-2">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Service</Label>
                  <Input
                    value={newServiceTitle}
                    onChange={(e) => setNewServiceTitle(e.target.value)}
                    placeholder="Service name"
                    className="h-8"
                  />
                </div>
                <div className="w-24 space-y-1">
                  <Label className="text-xs">Amount ($)</Label>
                  <Input
                    type="number"
                    value={newServiceAmount}
                    onChange={(e) => setNewServiceAmount(e.target.value)}
                    placeholder="0.00"
                    className="h-8"
                  />
                </div>
                <div className="w-24 space-y-1">
                  <Label className="text-xs">Cost ($)</Label>
                  <Input
                    type="number"
                    value={newServiceCost}
                    onChange={(e) => setNewServiceCost(e.target.value)}
                    placeholder="0.00"
                    className="h-8"
                  />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8"
                  onClick={handleAddService}
                  disabled={addingService || !newServiceTitle.trim()}
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Photos */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Photo Documentation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="mb-2 text-sm font-medium">Before</h4>
                {photosBefore.length === 0 ? (
                  <div className="flex items-center justify-center rounded-lg border-2 border-dashed py-6 text-muted-foreground">
                    <ImageIcon className="mr-2 h-5 w-5" />
                    <span className="text-sm">No before photos</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {photosBefore.map((url, i) => (
                      <div key={i} className="aspect-[4/3] overflow-hidden rounded-md">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Before ${i + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <Separator />
              <div>
                <h4 className="mb-2 text-sm font-medium">After</h4>
                {photosAfter.length === 0 ? (
                  <div className="flex items-center justify-center rounded-lg border-2 border-dashed py-6 text-muted-foreground">
                    <ImageIcon className="mr-2 h-5 w-5" />
                    <span className="text-sm">No after photos</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {photosAfter.map((url, i) => (
                      <div key={i} className="aspect-[4/3] overflow-hidden rounded-md">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`After ${i + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">
          {/* Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Property</span>
                <span className="font-medium">{workOrder.property.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Assigned</span>
                <span>{workOrder.assignedToUser?.name ?? "Unassigned"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Created</span>
                <span>{formatDate(workOrder.createdAt)}</span>
              </div>
              {workOrder.scheduledDate && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Scheduled</span>
                  <span>{formatDate(workOrder.scheduledDate)}</span>
                </div>
              )}
              {workOrder.executedDate && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Executed</span>
                  <span>{formatDate(workOrder.executedDate)}</span>
                </div>
              )}
              {workOrder.completedDate && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Completed</span>
                  <span>{formatDate(workOrder.completedDate)}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Alerts */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Scheduled Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              {workOrder.alerts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No alerts scheduled.
                </p>
              ) : (
                <div className="space-y-2">
                  {workOrder.alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="rounded-md border p-2 text-sm"
                    >
                      <p className="font-medium">
                        {formatDate(alert.date)}
                      </p>
                      {alert.note && (
                        <p className="text-muted-foreground">{alert.note}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Comments */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Comments ({workOrder.comments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {workOrder.comments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No comments yet.
                </p>
              ) : (
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {workOrder.comments.map((comment) => (
                    <div key={comment.id} className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {comment.user.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(comment.createdAt, "MMM d, h:mm a")}
                        </span>
                      </div>
                      <p className="text-sm">{comment.text}</p>
                    </div>
                  ))}
                </div>
              )}

              <Separator />
              <div className="flex gap-2">
                <Textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Add a comment..."
                  rows={2}
                  className="flex-1"
                />
                <Button
                  size="icon"
                  onClick={handleAddComment}
                  disabled={addingComment || !newComment.trim()}
                  className="self-end"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
