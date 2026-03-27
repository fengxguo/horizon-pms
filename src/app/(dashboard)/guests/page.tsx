"use client";

import { useEffect, useState, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Search, X } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface GuestListItem {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  sourceChannel: string | null;
  createdAt: string;
  _count: { reservations: number };
}

interface GuestDetail {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  gender: string | null;
  birthDate: string | null;
  language: string | null;
  sourceChannel: string | null;
  createdAt: string;
  reservations: Array<{
    id: string;
    checkin: string;
    checkout: string;
    status: string;
    property: { id: string; code: string; titleEn: string };
  }>;
}

export default function GuestsPage() {
  const [guests, setGuests] = useState<GuestListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedGuest, setSelectedGuest] = useState<GuestDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addingGuest, setAddingGuest] = useState(false);
  const [newGuest, setNewGuest] = useState({
    name: "",
    email: "",
    phone: "",
    sourceChannel: "",
  });

  const fetchGuests = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("q", search);

    const res = await fetch(`/api/guests?${params.toString()}`);
    const json = await res.json();
    if (json.success) {
      setGuests(json.data.items);
      setTotal(json.data.total);
    }
    setLoading(false);
  }, [search]);

  useEffect(() => {
    fetchGuests();
  }, [fetchGuests]);

  const handleRowClick = async (guestId: string) => {
    const res = await fetch(`/api/guests/${guestId}`);
    const json = await res.json();
    if (json.success) {
      setSelectedGuest(json.data);
      setDetailOpen(true);
    }
  };

  const handleAddGuest = async () => {
    if (!newGuest.name.trim()) return;
    setAddingGuest(true);
    try {
      const res = await fetch("/api/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newGuest.name,
          email: newGuest.email || null,
          phone: newGuest.phone || null,
          sourceChannel: newGuest.sourceChannel || null,
        }),
      });
      if (res.ok) {
        setNewGuest({ name: "", email: "", phone: "", sourceChannel: "" });
        setAddOpen(false);
        fetchGuests();
      }
    } finally {
      setAddingGuest(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Guests</h1>
          <p className="text-muted-foreground">
            {total} {total === 1 ? "guest" : "guests"} found
          </p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Guest
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Guest</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="guestName">Name *</Label>
                <Input
                  id="guestName"
                  value={newGuest.name}
                  onChange={(e) =>
                    setNewGuest((p) => ({ ...p, name: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="guestEmail">Email</Label>
                <Input
                  id="guestEmail"
                  type="email"
                  value={newGuest.email}
                  onChange={(e) =>
                    setNewGuest((p) => ({ ...p, email: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="guestPhone">Phone</Label>
                <Input
                  id="guestPhone"
                  value={newGuest.phone}
                  onChange={(e) =>
                    setNewGuest((p) => ({ ...p, phone: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="guestSource">Source Channel</Label>
                <Select
                  value={newGuest.sourceChannel || "none"}
                  onValueChange={(v) =>
                    setNewGuest((p) => ({
                      ...p,
                      sourceChannel: v === "none" ? "" : v,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select source" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="direct">Direct</SelectItem>
                    <SelectItem value="airbnb">Airbnb</SelectItem>
                    <SelectItem value="vrbo">VRBO</SelectItem>
                    <SelectItem value="booking">Booking.com</SelectItem>
                    <SelectItem value="referral">Referral</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setAddOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleAddGuest}
                  disabled={addingGuest || !newGuest.name.trim()}
                >
                  {addingGuest ? "Adding..." : "Add Guest"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by name, email, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="hidden md:table-cell">Email</TableHead>
              <TableHead className="hidden md:table-cell">Phone</TableHead>
              <TableHead className="hidden lg:table-cell">
                Source Channel
              </TableHead>
              <TableHead className="text-center"># Bookings</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : guests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  No guests found.
                </TableCell>
              </TableRow>
            ) : (
              guests.map((guest) => (
                <TableRow
                  key={guest.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleRowClick(guest.id)}
                >
                  <TableCell className="font-medium">{guest.name}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    {guest.email ?? "-"}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {guest.phone ?? "-"}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {guest.sourceChannel ? (
                      <Badge variant="outline">{guest.sourceChannel}</Badge>
                    ) : (
                      "-"
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {guest._count.reservations}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Guest Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedGuest?.name ?? "Guest Details"}</DialogTitle>
          </DialogHeader>
          {selectedGuest && (
            <div className="space-y-6">
              {/* Guest info */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">
                    {selectedGuest.email ?? "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">
                    {selectedGuest.phone ?? "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Language</p>
                  <p className="font-medium">
                    {selectedGuest.language ?? "Not set"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Source</p>
                  <p className="font-medium">
                    {selectedGuest.sourceChannel ?? "Not set"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Gender</p>
                  <p className="font-medium">
                    {selectedGuest.gender ?? "Not set"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    Guest Since
                  </p>
                  <p className="font-medium">
                    {formatDate(selectedGuest.createdAt)}
                  </p>
                </div>
              </div>

              {/* Booking history */}
              <div>
                <h3 className="mb-2 font-semibold">
                  Booking History ({selectedGuest.reservations.length})
                </h3>
                {selectedGuest.reservations.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No bookings found.
                  </p>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Property</TableHead>
                          <TableHead>Check-in</TableHead>
                          <TableHead>Check-out</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedGuest.reservations.map((res) => (
                          <TableRow key={res.id}>
                            <TableCell>
                              <span className="font-medium">
                                {res.property.code}
                              </span>{" "}
                              {res.property.titleEn}
                            </TableCell>
                            <TableCell>
                              {formatDate(res.checkin)}
                            </TableCell>
                            <TableCell>
                              {formatDate(res.checkout)}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  res.status === "ACTIVE"
                                    ? "default"
                                    : res.status === "COMPLETED"
                                    ? "secondary"
                                    : "outline"
                                }
                              >
                                {res.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
