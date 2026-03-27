"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Search } from "lucide-react";

interface PropertyListItem {
  id: string;
  code: string;
  titleEn: string;
  address: string | null;
  bedroomsCount: number;
  bathroomsCount: number;
  status: string;
  owner: { id: string; name: string } | null;
  resort: { id: string; name: string } | null;
}

interface ResortOption {
  id: string;
  name: string;
}

export default function PropertiesPage() {
  const router = useRouter();
  const [properties, setProperties] = useState<PropertyListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [resortId, setResortId] = useState("all");
  const [status, setStatus] = useState("all");
  const [resorts, setResorts] = useState<ResortOption[]>([]);
  const [userRole, setUserRole] = useState("");

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (resortId && resortId !== "all") params.set("resortId", resortId);
    if (status && status !== "all") params.set("status", status);

    const res = await fetch(`/api/properties?${params.toString()}`);
    const json = await res.json();
    if (json.success) {
      setProperties(json.data.items);
      setTotal(json.data.total);
    }
    setLoading(false);
  }, [search, resortId, status]);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  useEffect(() => {
    // Fetch user role
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) setUserRole(data.user.role);
      });
  }, []);

  useEffect(() => {
    // Extract unique resorts from properties for the filter
    const uniqueResorts = new Map<string, string>();
    properties.forEach((p) => {
      if (p.resort) {
        uniqueResorts.set(p.resort.id, p.resort.name);
      }
    });
    setResorts(
      Array.from(uniqueResorts.entries()).map(([id, name]) => ({ id, name }))
    );
  }, [properties]);

  const isAdminOrManager = userRole === "ADMIN" || userRole === "MANAGER";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Properties</h1>
          <p className="text-muted-foreground">
            {total} {total === 1 ? "property" : "properties"} found
          </p>
        </div>
        {isAdminOrManager && (
          <Button onClick={() => router.push("/properties/new")}>
            <Plus className="mr-2 h-4 w-4" />
            Add Property
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search code, title, address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={resortId} onValueChange={setResortId}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Resorts" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Resorts</SelectItem>
            {resorts.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="INACTIVE">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Title</TableHead>
              <TableHead className="hidden md:table-cell">Address</TableHead>
              <TableHead className="hidden lg:table-cell">Resort</TableHead>
              <TableHead className="hidden lg:table-cell">Owner</TableHead>
              <TableHead className="text-center">Bed</TableHead>
              <TableHead className="text-center">Bath</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : properties.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">
                  No properties found.
                </TableCell>
              </TableRow>
            ) : (
              properties.map((property) => (
                <TableRow
                  key={property.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => router.push(`/properties/${property.id}`)}
                >
                  <TableCell className="font-medium">
                    {property.code}
                  </TableCell>
                  <TableCell>{property.titleEn}</TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">
                    {property.address ?? "-"}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {property.resort?.name ?? "-"}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {property.owner?.name ?? "-"}
                  </TableCell>
                  <TableCell className="text-center">
                    {property.bedroomsCount}
                  </TableCell>
                  <TableCell className="text-center">
                    {property.bathroomsCount}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        property.status === "ACTIVE" ? "default" : "secondary"
                      }
                    >
                      {property.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
