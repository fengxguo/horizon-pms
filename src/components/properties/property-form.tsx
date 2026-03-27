"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const AMENITIES_OPTIONS = [
  { key: "pool", label: "Pool" },
  { key: "hotTub", label: "Hot Tub" },
  { key: "bbqGrill", label: "BBQ Grill" },
  { key: "wifi", label: "WiFi" },
  { key: "ac", label: "Air Conditioning" },
  { key: "washerDryer", label: "Washer/Dryer" },
  { key: "parking", label: "Parking" },
  { key: "garage", label: "Garage" },
  { key: "gym", label: "Gym" },
  { key: "fireplace", label: "Fireplace" },
  { key: "balcony", label: "Balcony" },
  { key: "patio", label: "Patio" },
  { key: "oceanView", label: "Ocean View" },
  { key: "petFriendly", label: "Pet Friendly" },
  { key: "elevator", label: "Elevator" },
  { key: "wheelchair", label: "Wheelchair Accessible" },
];

const TIMEZONE_OPTIONS = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Phoenix",
  "Pacific/Honolulu",
  "America/Anchorage",
];

const CONTRACT_TYPES = [
  { value: "exclusive", label: "Exclusive" },
  { value: "non_exclusive", label: "Non-Exclusive" },
  { value: "owner_managed", label: "Owner Managed" },
];

interface Owner {
  id: string;
  name: string;
  email: string;
}

interface PropertyFormProps {
  property: {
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
    resortId: string | null;
    ownerId: string | null;
    bedroomsCount: number;
    bathroomsCount: number;
    livingAreaSqft: number | null;
    timezone: string;
    contractType: string | null;
    amenities: Record<string, boolean> | null;
    resort: { id: string; name: string } | null;
  };
  onSaved: () => void;
}

export function PropertyForm({ property, onSaved }: PropertyFormProps) {
  const [saving, setSaving] = useState(false);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [selectedOwnerId, setSelectedOwnerId] = useState(
    property.ownerId ?? ""
  );

  useEffect(() => {
    fetch("/api/users/owners")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setOwners(data);
      })
      .catch(() => {});
  }, []);

  const [form, setForm] = useState({
    code: property.code,
    titleEn: property.titleEn,
    titleEs: property.titleEs ?? "",
    titlePt: property.titlePt ?? "",
    address: property.address ?? "",
    city: property.city ?? "",
    state: property.state ?? "",
    zip: property.zip ?? "",
    county: property.county ?? "",
    country: property.country,
    timezone: property.timezone,
    contractType: property.contractType ?? "",
    livingAreaSqft: property.livingAreaSqft?.toString() ?? "",
    amenities: property.amenities ?? {},
  });

  const handleChange = (
    field: string,
    value: string | number | Record<string, boolean>
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const toggleAmenity = (key: string) => {
    setForm((prev) => ({
      ...prev,
      amenities: {
        ...prev.amenities,
        [key]: !prev.amenities[key],
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/properties/${property.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code,
          titleEn: form.titleEn,
          ownerId: selectedOwnerId || null,
          titleEs: form.titleEs || null,
          titlePt: form.titlePt || null,
          address: form.address || null,
          city: form.city || null,
          state: form.state || null,
          zip: form.zip || null,
          county: form.county || null,
          country: form.country,
          timezone: form.timezone,
          contractType: form.contractType || null,
          livingAreaSqft: form.livingAreaSqft
            ? parseInt(form.livingAreaSqft, 10)
            : null,
          amenities: form.amenities,
        }),
      });
      if (res.ok) {
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title Translations */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Property Title</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="titleEn">Title (English)</Label>
            <Input
              id="titleEn"
              value={form.titleEn}
              onChange={(e) => handleChange("titleEn", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="titleEs">Title (Spanish)</Label>
            <Input
              id="titleEs"
              value={form.titleEs}
              onChange={(e) => handleChange("titleEs", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="titlePt">Title (Portuguese)</Label>
            <Input
              id="titlePt"
              value={form.titlePt}
              onChange={(e) => handleChange("titlePt", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Location */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Location</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              value={form.address}
              onChange={(e) => handleChange("address", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="city">City</Label>
            <Input
              id="city"
              value={form.city}
              onChange={(e) => handleChange("city", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="state">State</Label>
            <Input
              id="state"
              value={form.state}
              onChange={(e) => handleChange("state", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="zip">ZIP Code</Label>
            <Input
              id="zip"
              value={form.zip}
              onChange={(e) => handleChange("zip", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="county">County</Label>
            <Input
              id="county"
              value={form.county}
              onChange={(e) => handleChange("county", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="country">Country</Label>
            <Input
              id="country"
              value={form.country}
              onChange={(e) => handleChange("country", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="code">Property Code</Label>
            <Input
              id="code"
              value={form.code}
              onChange={(e) => handleChange("code", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="livingAreaSqft">Living Area (sqft)</Label>
            <Input
              id="livingAreaSqft"
              type="number"
              value={form.livingAreaSqft}
              onChange={(e) => handleChange("livingAreaSqft", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Timezone</Label>
            <Select
              value={form.timezone}
              onValueChange={(v) => handleChange("timezone", v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONE_OPTIONS.map((tz) => (
                  <SelectItem key={tz} value={tz}>
                    {tz}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Contract Type</Label>
            <Select
              value={form.contractType || "none"}
              onValueChange={(v) =>
                handleChange("contractType", v === "none" ? "" : v)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {CONTRACT_TYPES.map((ct) => (
                  <SelectItem key={ct.value} value={ct.value}>
                    {ct.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Owner</Label>
            <Select
              value={selectedOwnerId || "none"}
              onValueChange={(v) =>
                setSelectedOwnerId(v === "none" ? "" : v)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select owner" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No owner</SelectItem>
                {owners.map((owner) => (
                  <SelectItem key={owner.id} value={owner.id}>
                    {owner.name} ({owner.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Amenities */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Amenities</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {AMENITIES_OPTIONS.map((amenity) => (
              <div key={amenity.key} className="flex items-center space-x-2">
                <Checkbox
                  id={`amenity-${amenity.key}`}
                  checked={!!form.amenities[amenity.key]}
                  onCheckedChange={() => toggleAmenity(amenity.key)}
                />
                <Label
                  htmlFor={`amenity-${amenity.key}`}
                  className="text-sm font-normal cursor-pointer"
                >
                  {amenity.label}
                </Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
