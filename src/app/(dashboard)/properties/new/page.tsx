"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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
  CardDescription,
} from "@/components/ui/card";

interface Owner {
  id: string;
  name: string;
  email: string;
}

interface Resort {
  id: string;
  name: string;
}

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

const AMENITIES_OPTIONS = [
  { key: "pool", label: "Pool" },
  { key: "hotTub", label: "Hot Tub" },
  { key: "bbqGrill", label: "BBQ Grill" },
  { key: "gameRoom", label: "Game Room" },
  { key: "theaterRoom", label: "Theater Room" },
  { key: "wifi", label: "WiFi" },
  { key: "washerDryer", label: "Washer/Dryer" },
  { key: "garage", label: "Garage" },
  { key: "gym", label: "Gym" },
  { key: "lakeView", label: "Lake View" },
  { key: "oceanView", label: "Ocean View" },
  { key: "mountainView", label: "Mountain View" },
  { key: "fireplace", label: "Fireplace" },
  { key: "petFriendly", label: "Pet Friendly" },
  { key: "evCharger", label: "EV Charger" },
  { key: "smartHome", label: "Smart Home" },
];

const DEFAULT_SERVICES = [
  { key: "cleaningFee", label: "Cleaning Fee" },
  { key: "insurance", label: "Insurance" },
];

export default function NewPropertyPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [resorts, setResorts] = useState<Resort[]>([]);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    code: "",
    titleEn: "",
    titleEs: "",
    titlePt: "",
    address: "",
    city: "",
    state: "",
    zip: "",
    county: "",
    country: "US",
    ownerId: "",
    resortId: "",
    bedroomsCount: "0",
    bathroomsCount: "0",
    livingAreaSqft: "",
    timezone: "America/New_York",
    contractType: "",
    amenities: {} as Record<string, boolean>,
    commissionOwnerPct: "70",
    commissionCompanyPct: "30",
    defaultServices: {} as Record<string, boolean>,
  });

  useEffect(() => {
    fetch("/api/users/owners")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setOwners(data);
      })
      .catch(() => {});

    fetch("/api/resorts")
      .then((res) => res.json())
      .then((data) => {
        const items = Array.isArray(data)
          ? data
          : data?.data?.items ?? data?.data ?? [];
        if (Array.isArray(items)) setResorts(items);
      })
      .catch(() => {});
  }, []);

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCommissionChange = (
    field: "commissionOwnerPct" | "commissionCompanyPct",
    value: string
  ) => {
    const num = parseFloat(value) || 0;
    if (field === "commissionOwnerPct") {
      setForm((prev) => ({
        ...prev,
        commissionOwnerPct: value,
        commissionCompanyPct: String(Math.max(0, 100 - num)),
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        commissionCompanyPct: value,
        commissionOwnerPct: String(Math.max(0, 100 - num)),
      }));
    }
  };

  const toggleAmenity = (key: string) => {
    setForm((prev) => ({
      ...prev,
      amenities: { ...prev.amenities, [key]: !prev.amenities[key] },
    }));
  };

  const toggleDefaultService = (key: string) => {
    setForm((prev) => ({
      ...prev,
      defaultServices: {
        ...prev.defaultServices,
        [key]: !prev.defaultServices[key],
      },
    }));
  };

  const handleSave = async () => {
    setError("");

    if (!form.code.trim() || !form.titleEn.trim()) {
      setError("Property code and title (English) are required.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code.trim(),
          titleEn: form.titleEn.trim(),
          titleEs: form.titleEs.trim() || null,
          titlePt: form.titlePt.trim() || null,
          address: form.address.trim() || null,
          city: form.city.trim() || null,
          state: form.state.trim() || null,
          zip: form.zip.trim() || null,
          county: form.county.trim() || null,
          country: form.country.trim(),
          ownerId: form.ownerId || null,
          resortId: form.resortId || null,
          bedroomsCount: parseInt(form.bedroomsCount, 10) || 0,
          bathroomsCount: parseInt(form.bathroomsCount, 10) || 0,
          livingAreaSqft: form.livingAreaSqft
            ? parseInt(form.livingAreaSqft, 10)
            : null,
          timezone: form.timezone,
          contractType: form.contractType || null,
          amenities: form.amenities,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to create property.");
        return;
      }

      const data = await res.json();
      const propertyId = data.data?.id;
      if (propertyId) {
        router.push(`/properties/${propertyId}`);
      } else {
        router.push("/properties");
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push("/properties")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">New Property</h1>
          <p className="text-muted-foreground">
            Fill in the details to create a new property listing.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Property Title */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Property Title</CardTitle>
          <CardDescription>
            Enter the property name in one or more languages.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="titleEn">
              Title (English) <span className="text-red-500">*</span>
            </Label>
            <Input
              id="titleEn"
              value={form.titleEn}
              onChange={(e) => handleChange("titleEn", e.target.value)}
              placeholder="Sunset Beach Villa"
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
              placeholder="123 Ocean Drive"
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

      {/* Owner & Resort */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Owner & Resort</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Owner</Label>
            <Select
              value={form.ownerId || "none"}
              onValueChange={(v) =>
                handleChange("ownerId", v === "none" ? "" : v)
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
          <div className="space-y-2">
            <Label>Resort</Label>
            <Select
              value={form.resortId || "none"}
              onValueChange={(v) =>
                handleChange("resortId", v === "none" ? "" : v)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select resort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No resort</SelectItem>
                {resorts.map((resort) => (
                  <SelectItem key={resort.id} value={resort.id}>
                    {resort.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
            <Label htmlFor="code">
              Property Code <span className="text-red-500">*</span>
            </Label>
            <Input
              id="code"
              value={form.code}
              onChange={(e) => handleChange("code", e.target.value)}
              placeholder="PROP-001"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bedroomsCount">Bedrooms</Label>
            <Input
              id="bedroomsCount"
              type="number"
              min="0"
              value={form.bedroomsCount}
              onChange={(e) => handleChange("bedroomsCount", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bathroomsCount">Bathrooms</Label>
            <Input
              id="bathroomsCount"
              type="number"
              min="0"
              value={form.bathroomsCount}
              onChange={(e) => handleChange("bathroomsCount", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="livingAreaSqft">Living Area (sqft)</Label>
            <Input
              id="livingAreaSqft"
              type="number"
              min="0"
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
        </CardContent>
      </Card>

      {/* Amenities */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Amenities</CardTitle>
          <CardDescription>
            Select the amenities available at this property.
          </CardDescription>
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

      {/* Commission Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Commission Configuration</CardTitle>
          <CardDescription>
            Set the revenue split between owner and company. Must total 100%.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="commissionOwnerPct">Owner %</Label>
            <Input
              id="commissionOwnerPct"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={form.commissionOwnerPct}
              onChange={(e) =>
                handleCommissionChange("commissionOwnerPct", e.target.value)
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="commissionCompanyPct">Company %</Label>
            <Input
              id="commissionCompanyPct"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={form.commissionCompanyPct}
              onChange={(e) =>
                handleCommissionChange("commissionCompanyPct", e.target.value)
              }
            />
          </div>
          {parseFloat(form.commissionOwnerPct) +
            parseFloat(form.commissionCompanyPct) !==
            100 && (
            <p className="text-sm text-red-600 sm:col-span-2">
              Owner % and Company % must add up to 100%.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Default Services */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Default Services</CardTitle>
          <CardDescription>
            Select which services auto-apply to new bookings for this property.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {DEFAULT_SERVICES.map((svc) => (
              <div key={svc.key} className="flex items-center space-x-2">
                <Checkbox
                  id={`svc-${svc.key}`}
                  checked={!!form.defaultServices[svc.key]}
                  onCheckedChange={() => toggleDefaultService(svc.key)}
                />
                <Label
                  htmlFor={`svc-${svc.key}`}
                  className="text-sm font-normal cursor-pointer"
                >
                  {svc.label}
                </Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => router.push("/properties")}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating...
            </>
          ) : (
            "Create Property"
          )}
        </Button>
      </div>
    </div>
  );
}
