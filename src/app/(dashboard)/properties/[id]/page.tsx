"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft } from "lucide-react";
import { formatCents, formatDate } from "@/lib/utils";
import { PropertyForm } from "@/components/properties/property-form";
import { RoomEditor } from "@/components/properties/room-editor";
import { PhotoGallery } from "@/components/properties/photo-gallery";
import { PricingTable } from "@/components/properties/pricing-table";

interface PropertyDetail {
  id: string;
  code: string;
  titleEn: string;
  titleEs: string | null;
  titlePt: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  county: string | null;
  country: string;
  geoLat: number | null;
  geoLng: number | null;
  resortId: string | null;
  ownerId: string | null;
  bedroomsCount: number;
  bathroomsCount: number;
  livingAreaSqft: number | null;
  timezone: string;
  contractType: string | null;
  amenities: Record<string, boolean> | null;
  status: string;
  owner: { id: string; name: string; email: string } | null;
  resort: { id: string; name: string } | null;
  rooms: Array<{
    id: string;
    type: string;
    beds: unknown;
    isMaster: boolean;
    isPrivate: boolean;
    hasTv: boolean;
    hasDvd: boolean;
    hasBalcony: boolean;
    hasSharedBathroom: boolean;
  }>;
  photos: Array<{
    id: string;
    url: string;
    description: string | null;
    sortOrder: number;
  }>;
  files: Array<{
    id: string;
    titleEn: string;
    category: string;
    fileUrl: string;
    fileType: string | null;
    createdAt: string;
  }>;
  propertyServices: Array<{
    id: string;
    titleEn: string;
    titleEs: string | null;
    titlePt: string | null;
    category: string;
    amount: number;
    vendorCost: number;
    chargeType: string;
    isTaxable: boolean;
    isDefaultForBooking: boolean;
  }>;
  bills: Array<{
    id: string;
    companyName: string;
    category: string;
    accountNumber: string | null;
    dueDate: string | null;
    autoPay: boolean;
    amount: number;
  }>;
}

export default function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [property, setProperty] = useState<PropertyDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProperty = async () => {
    setLoading(true);
    const res = await fetch(`/api/properties/${id}`);
    const json = await res.json();
    if (json.success) {
      setProperty(json.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProperty();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <p className="text-muted-foreground">Loading property...</p>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="flex h-48 items-center justify-center">
        <p className="text-muted-foreground">Property not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              {property.code} - {property.titleEn}
            </h1>
            <Badge
              variant={property.status === "ACTIVE" ? "default" : "secondary"}
            >
              {property.status}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {property.address}
            {property.resort && ` | ${property.resort.name}`}
            {property.owner && ` | Owner: ${property.owner.name}`}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="general">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="rooms">Rooms</TabsTrigger>
          <TabsTrigger value="pricing">Pricing</TabsTrigger>
          <TabsTrigger value="photos">Photos</TabsTrigger>
          <TabsTrigger value="bills">Bills</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <PropertyForm
            property={property}
            onSaved={() => fetchProperty()}
          />
        </TabsContent>

        <TabsContent value="rooms">
          <RoomEditor
            propertyId={property.id}
            rooms={property.rooms}
            onSaved={() => fetchProperty()}
          />
        </TabsContent>

        <TabsContent value="pricing">
          <PricingTable
            propertyId={property.id}
            services={property.propertyServices}
            onSaved={() => fetchProperty()}
          />
        </TabsContent>

        <TabsContent value="photos">
          <PhotoGallery
            propertyId={property.id}
            photos={property.photos}
            onSaved={() => fetchProperty()}
          />
        </TabsContent>

        <TabsContent value="bills">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Account #</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Auto Pay</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {property.bills.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      No bills found.
                    </TableCell>
                  </TableRow>
                ) : (
                  property.bills.map((bill) => (
                    <TableRow key={bill.id}>
                      <TableCell className="font-medium">
                        {bill.companyName}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{bill.category}</Badge>
                      </TableCell>
                      <TableCell>{bill.accountNumber ?? "-"}</TableCell>
                      <TableCell>{bill.dueDate ?? "-"}</TableCell>
                      <TableCell className="text-right">
                        {formatCents(bill.amount)}
                      </TableCell>
                      <TableCell>
                        {bill.autoPay ? "Yes" : "No"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="files">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {property.files.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      No files found.
                    </TableCell>
                  </TableRow>
                ) : (
                  property.files.map((file) => (
                    <TableRow key={file.id}>
                      <TableCell className="font-medium">
                        {file.titleEn}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{file.category}</Badge>
                      </TableCell>
                      <TableCell>{file.fileType ?? "-"}</TableCell>
                      <TableCell>
                        {formatDate(file.createdAt)}
                      </TableCell>
                      <TableCell>
                        <a
                          href={file.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary underline hover:no-underline"
                        >
                          Download
                        </a>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
